import {MZ_DAY_RATE,MZ_EDIT_DAY_RATE,tickDayClock} from './day-clock.js';
import { StreetCube } from './streetcube.js';
import { Drift } from './drift.js';
import { Squares } from './nearby.js';
import { MOTION } from '../../../src/core/charmotion.js';
import { cutAll } from '../../../src/core/pieces.js';
import { detailedBuildingsVisible } from './skyline.js';
import {validCargoId} from './cargo-key.js';
import { scaleFog } from '../../../src/core/atmosphere-profile.js';
import { FILM } from '../../../src/core/filmtone.js';
import { mappedBusinessFields, sourceBusinessName, displayBuildingName } from './business-display.js';
import { meltIntoSky } from '../../../src/core/glsl.js';
import { CAST as EVERYBODY } from './looks.js';
// a phone keeps four of the eight styled people: each one is a body and its textures in memory
const CAST = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? EVERYBODY.filter(p => !p.styled || ['corner', 'market', 'southside', 'protea'].includes(p.styled)) : EVERYBODY;
import { provinceOf } from './daily-rules.js';
import { plates } from '../../../src/core/plates.js';
import { topAt, ahead } from './parkour.js';
import { Eyes } from './eyes.js';
import {cameraRoute,cameraFirst,boardingView,traversalView,cockpitView,cameraNear,faceEye,rearBoom} from '../../../src/core/perspective.js';
import { flight, upstairs } from './flight.js';
import { covered, insist } from './backdrop.js';
import { Aim } from './aim.js';
import { Travel } from './travel.js';
import { bodies, dye } from './faces.js';
import { Extras } from './extras.js';
import { Roofs, pose as holdWall } from './climb.js';
import { makeLook } from '../../../src/core/builderchars.js';
import { Lakes } from './lakes.js';
import { Contact, past, overhead, raised } from './contact.js';
import { lightCars } from './carfinish.js';
import {board,finishDoor,poseDoor,beginMovingExit,coastAbandoned,MOVING_EXIT_SPEED} from './boarding.js';
import {posePlayerInCar,releasePlayerCar} from './vehicle-occupants.js';
import {tendPorches,frontages,yards} from './yards.js';
import {FRONTAGE_CLOCK,planFrontages,frontageLights,makeFrontage,disposeFrontage} from './mixed-use-frontage.js';
import {StreetPlay} from './streetplay.js';
import {CapeLife} from './cape.js';
import {ICONS,landmark} from './landmarks.js';
import { KEEP, toWorld } from './homeplan.js';
import { resumeApartment, startupStatus } from './startup.js';
import {roomAssetStatus,roomDrawStatus,cancelRoomDraw,ROOM_ASSET_LIMIT} from './room-readiness.js';
import { Flair } from './flair.js';
import { Onlookers } from './onlookers.js';
import { Wits } from './wits.js';
import { ShopFolk, eats, sells } from './shopfolk.js';
import { shopHours, isShopOpen } from './shop-hours.js';
import { Lives } from './lives.js';
import { Icons, TRUE_HEIGHT, hidden, solids, taken } from './icons.js';
import { Touring } from './touring.js';
import { Decks, level, StreetFloor, nearbyDeckTiles, roadTileReady, barrierSupport, barrierLanding, barrierMantle } from './decks.js';
import {CurbIndex} from './curbs.js';
import { quays } from './quays.js';
import { Ramps } from './ramps.js';
import {parkSite,buildSocialPark,PARK_HALF} from './social-parks.js';
import {RoofHangouts} from './roof-hangouts.js';
import { Horizon } from './horizon.js';
import { Homes } from './homes.js';
import { Sitting } from './sitting.js';
import { Indoors } from './indoors.js';
import { Flow,carBirthGate } from './flow.js';
import { BREE, suite, suiteReady } from './penthouse.js';
// GeoWorld: one Core, many streamed regions. Owns the active region frame, the floating origin, tile streaming (async, cancellable, budgeted), LOD, the road graph,
// the player, the car, the living-world simulation, persistence, and the `world.*` commands. Core's renderer, sky, character, entity registry and command boundary are reused as is.
import * as THREE from 'three';
import {WindowNightClock,NIGHT_OCCUPANCY} from './night-cycle.js';
import { DataProvider, Storage } from './data.js';
import { writeCheckpoint } from './local-checkpoint.js';
import { CHAPTER_HOME,canStartChapter,chapterData,chapterHere,chapterEvent,chapterCycle,ownedStoryHouse,storyStart } from './chapter-one.js';
import { gameProfile } from '../../../ui/mzanzi-state.js';
import { RegionFrame, zoneOf, fromLatLon, toLatLon } from './georef.js';
import { Daylight } from './daylight.js';
import { Skies } from './skies.js';
import { GROUND, SunField, LampWindow, loadSurfaces, inShadowAll } from './ground.js';
import { HeightField, landMask, terrainGeometry, pressing, landColor, lodStride, setLand, setRock, rockOf } from './terrain.js';
import { GeoOcean } from './ocean.js';
import { Country } from './country.js';
import { canonicalNeighbors, stitchCountryField, terrainReport } from './terrain-seam.js';
import { waters, rails, vines } from './countryside.js'; import { clearOfRails } from './railclear.js';
import { bridges, surface } from './railbridges.js';
const EDGE = 0.025;   // degrees round a detailed region that still count as inside it
import { CLASS_ORDER } from '../../../src/core/vehclasses.js';
import { clearRoads } from './crossings.js';
import { RoadGraph, carveRoads, meetDecks, earthworks, roadGeometries, layRoads, toGeometry, laneInfo, carriageWidth, CLASSES, roadEndCaps } from './roads.js';
import { Launch, NightDrive } from './coast.js';
import { Beams } from './beams.js';
import { SURF, SurfaceMap, roadWidth } from './surface.js';
import { mappedPortAreas } from './port-areas.js';
import { Flora, KIND, landRaster, CELL as LAND_CELL } from './flora.js';
import { grassGroundReady, grassSupport, grassRoadClear } from './flora-clearance.js';
import { GrassField, windU, PLANTING } from './foliage.js';
import { assembleStations, spot } from './stations.js';
import { aprons } from './forecourt.js';
import { Knockout, physicalBodyOwns } from './ko.js';
import { biomeAt, gradeAt, identityOf } from './identity.js';
import { Places, liveryOf } from './places.js';
import { TalkCam } from './talkcam.js';
import { Hug } from './hug.js';
import { Trespass } from './trespass.js';
import { Brawl } from './brawl.js';
import { normalizeMassing } from './massing.js';
import { buildGeometry, stepsBack, tileMaterial, fadeIn, BuildingIndex, streetPropSteps, streetPropRoad, gantrySteps, truthOf, uSoil } from './buildings.js';
import { Venues } from './venues.js';
import { isGrocery } from './grocerplan.js';
import { Precincts } from './precincts.js';
import { Minds } from './minds.js';
import { mergeParts } from './mergeparts.js';
import { Radio } from './radio.js';
import { StreetLife } from './streetlife.js';
import { Folk } from './folk.js';
import { Threat } from './threat.js';
import { DriveCam } from './drivecam.js';
import { LAMPS, lampMapSteps, shopLampMapSteps, lampGeometry, lampMaterial, bulbCloud, bulbMaterial } from './lighting.js';
import { Sim } from './sim.js';
import { LEVIATHAN } from '../../../src/core/leviathan.js';
import { materialsFor } from '../../../src/core/boxbatch.js';
import { propModels } from '../../../src/core/propmodels.js';
import { boxPush } from './solid.js';
import { dressShop } from './shopback.js';
import { Clutter } from './clutter.js';
import { Stage, FIRM } from './stage.js';
import { working } from './wear.js'; import { Graffiti } from './graffiti.js'; import { Papers } from './papers.js'; import { WallArt } from './wallart.js'; import { Ball } from './ball.js';
import { fillSteps, joinEdge } from './infill.js';
import { clearGeneratedPlots } from './infill-clearance.js';
import { Smash } from './smash.js';
import { Glass } from './glass.js';
import { Cover } from './cover.js';
import { Crashes } from './crash.js';
import { Afloat } from './afloat.js';
import { applyStyle } from './style.js';
import { Fences } from './fences.js';
import { Steeples } from './steeples.js';
import { Pylons } from './pylons.js';
import { Trains } from './trains.js';
import { Umbrellas } from './umbrellas.js';
import { StreetSkate } from './skating.js';
import { Hospitals } from './hospitals.js';
import { Climate, STATES as SKIES, LABEL as SKYNAME } from './climate.js';
import { Life } from './life.js';
import { Shell } from './shell.js';
import { CityAudio } from '../../../src/core/cityaudio.js';
import { LeviathanUI } from '../../../src/core/leviathanui.js';
import { WorldRig } from './rig.js';
import { Police } from './police.js';
import { Law, nearestCar } from './law.js';
import { Walker, Car } from './vehicle.js';
import { Stride, easeOff } from './stride.js';
import { Wilds } from './wilds.js';
import { Summit } from './summit.js';
import { Ranger } from './ranger.js';
import { leadSpeed, leadPoints, jobBudget, streamPriority, streamCandidates, streetWarm, lampPostVisible } from './lead.js';

const smooth01 = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const BUDGET = { loadRadius: 1700, unloadRadius: 2300, maxTiles: 26, maxFetch: 3, nearIn: 340, nearOut: 430, midIn: 1100, midOut: 1250, jobMs: 5, edits: 400, actors: 700 };
const START = { lat: -33.9206, lon: 18.4233 };          // Company's Garden / Adderley Street, with Table Mountain behind
const ASSETS = { tree: [0x4d6b3a, 3.2], lamp: [0x3a3a3c, 4.6], bench: [0x8a6a4a, 0.5], cone: [0xe0662b, 0.7], crate: [0x9a7b52, 1.0] };

/* everywhere outside the three city regions: no fixed tile list, country.js knows what is mapped where */
const COUNTRY = { name: 'South Africa', country: true, tiles: {}, tile: 1000, bbox: [-35.2, 16.3, -21.9, 33.1] };
export const COMMANDS = {
  'world.job.start': '{kind:"sprint"|"courier"} → timed job from a connected street in a loaded city.',
  'world.train.call': '{} → send a train along the mapped railway line nearest you (outside the three city regions).',
  'world.job.status': '{} → active job, time, next gate, credits and completion count.',
  'world.job.cancel': '{} → abandon the active job.',
  'world.open': '{lat?, lon?, region?:"capetown", resume?:true} → enter the streamed South Africa world. Asynchronous: poll world.region.describe until ready is true.',
  'world.close': '{} → leave the world and return to the island.',
  'world.vehicle.class': '{id:"sedan"|"metro"|"hatch"|"citi"|"cross"|"suv"|"estate"|"mpv"|"exec"|"dcab"|"courier"|"sports"|"taxi"|"bakkie"|"van"|"truck"} → change what your vehicle is (body, mass, driven axle, handling profile). V cycles.',
  'world.goto': '{lat, lon} or {x, z} (region metres) or {place:"Johannesburg"} → move the player anywhere in South Africa. Detailed regions stream real streets and buildings; elsewhere the ground is generated from national relief with the OSM trunk roads.',
  'world.region.describe': '{} → region, coverage, loaded tiles, counts, data sources and attribution.',
  'world.curbs.inspect': '{x,z,y?,radius?} → nearby loaded kerb-top edge polylines; region metres, not skating execution.',
  'world.region.load': '{tiles?:[[tx,tz]...], radius?:100..3000} → prefetch tile data (no meshes). Max 40 tiles.',
  'world.region.generate': '{region, bbox:[s,w,n,e]} → regions are generated offline (tools/world/import.py); returns the exact command.',
  'world.terrain.inspect': '{x?,z?,lat?,lon?} → exact ground position, active height source, tile min/max, rendered mesh bounds and neighbor grades.',
  'world.surface.inspect': '{x,z} (region metres, default the player) → what is on the ground there: road, pavement, path, building, green, water, beach or none; and whether a plant may grow.',
  'world.road.inspect': '{x,z} or {id} → class, name, lanes (mapped or inferred), speed, oneway, surface, bridge, edits.',
  'world.road.edit': '{id, patch:{closed?, speed?:2..45 m/s, name?}, dryRun?} → player-authored override stored apart from the OSM data. One undo step.',
  'world.building.inspect': '{x,z} or {id} → footprint, height and where it came from (tag, levels or inferred), roof, LOD state, interactive.',
  'world.building.populate': '{id|x,z, count:1..12, dryRun?} → add persistent pedestrians around a building.',
  'world.assets.place': `{type:"${Object.keys(ASSETS).join('|')}", x,z or lat,lon, yaw?, dryRun?} → place a prop; kept as an override (max ${BUDGET.edits}). One undo step.`,
  'world.simulation.inspect': '{} → actors by tier, kind and a sample.',
  'world.performance.report': '{} → frame time, draw calls, triangles, tiles, streaming latency, heap.',
  'world.weather': '{state?:"auto"|"fair"|"fine"|"windy"|"grey"|"shower"|"rain"|"storm"} → hold a kind of weather, or "auto" for the seeded forecast of the region. Without state: what it is doing now.',
  'world.mode': '{mode:"play"|"edit"} → Play is the game; Edit adds god view, time, props, road tools and crowds.',
  'world.view.god': '{on:true|false, lat?, lon?, height?:40..4200000} → fly over the whole country (Edit mode).',
  'world.summit.status': '{} → Table Mountain hike state: phase, timer, stations, stamina, weather, scrambles, photos, progress.',
  'world.summit.start': '{} → start the timed ascent of Platteklip Gorge (also starts when you walk past the trailhead).',
  'world.summit.goto': '{station:"trailhead"|"lower"|"gorge"|"upper"|"plateau"|"beacon"} → put the walker at a station.',
  'world.summit.photo': '{} → take a photo (counts a photo spot you face, or a dassie in view).',
  'world.summit.cable': '{up?:true|false} → ride the cableway from the station you stand at (disqualifies the on-foot medal).',
  'world.summit.weather': '{state:"clear"|"breezy"|"tablecloth"|"rain"} → force the mountain weather.',
  'world.summit.stamina': '{value:0..100} → set stamina (testing).',
  'world.summit.reset': '{} → clear hike progress.',
  'world.peak.status': '{} → peak challenge state (every place except the Table Mountain trail): peak, checkpoints, timer, stamina, weather, wildlife, progress.',
  'world.peak.plan': '{} → pick the highest ground within 3 km and lay a guide line with three checkpoints.',
  'world.peak.start': '{} → start the timed ascent.',
  'world.peak.goto': '{checkpoint:"c1"|"c2"|"c3"|"top"} → put the walker just before a checkpoint.',
  'world.peak.photo': '{} → photograph a dassie in view or the summit flag.',
  'world.peak.weather': '{state:"clear"|"breezy"|"tablecloth"|"rain"} → force the weather.',
  'world.peak.stamina': '{value:0..100} → set stamina (testing).',
  'world.save': '{} → write the world state now.'
};

/* A grocery store that the map only knows as a building gets a place of its own, so it has a name over a door like all the others */
export function tagged(d) { const out = [], l = (d.pois || []).filter(p => isGrocery(p.k, p.n)); for (const b of d.buildings) { if (!b.shop || b.am === 'fuel' || !isGrocery('shop:' + b.shop, sourceBusinessName(b)) || l.some(p => pointIn(p.x / 10, p.z / 10, b.p))) continue; let x = 0, z = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i] / n; z += b.p[i + 1] / n; } out.push({ id: Math.abs(b.id) % 2 ** 31, k: 'shop:' + b.shop, n: sourceBusinessName(b) || (b.shop === 'supermarket' ? 'Supermarket' : 'Corner shop'), x: Math.round(x), z: Math.round(z) }); } return out; }
export class GeoWorld {
  get active() { return !!(this.a.session && this.a.session.has('geo')); }   // the session owns it (enter/leave 'geo')
  constructor(app) {
    this.a = app; this.loading = false; this.ready = false; this.provider = new DataProvider(); this.group = new THREE.Group(); this.group.name = 'geo'; this.group.visible = false; app.scene.add(this.group);
    this.mode = 'play'; this.god = null; this.boost = 1; this.graph = new RoadGraph(); this.graph.wall = (x, z) => this.bi?.inside(x, z); this.surface = new SurfaceMap(1000); this.surfaceOn = typeof location === 'undefined' || new URLSearchParams(location.search).get('surface') !== '0';  /* ?surface=0 turns the shared surface rules off (A/B frames only) */ this.bi = new BuildingIndex(); this.sim = new Sim(this.graph); this.group.add(this.sim.group);
    this.tour = new Touring(this);
    // Soft contact directly below the walker or vehicle, including in shade.
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2), new THREE.ShaderMaterial({
      transparent:true, depthWrite:false,
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 vUv; void main(){float r=distance(vUv,vec2(.5));gl_FragColor=vec4(.01,.015,.025,.46*(1.-smoothstep(.06,.5,r)));}'
    }));
    contact.visible = false;
    this.group.add(contact);
    this.contact = contact;
    this.stride = new Stride(); this.walker = new Walker(); this.skate = new StreetSkate(this); this.walker.onLand = v => this.landed(v); this.walker.onGrip = () => { this.a.fx?.play?.('step', .5); this.a.hap?.(); if (!this.climbed) { this.climbed = true; this.say('Forward climbs · jump leaps · back and jump lets go', 4500); } }; this.bumps = new Contact(this); this.car = new Car(); this.group.add(this.car.root);
    this.launch=new Launch(this.group); this.venues=new Venues(this); this.radio=new Radio(this); this.streetlife=new StreetLife(this); this.folk=new Folk(this);this.threat=new Threat(this);
    this.grainU = { uOrg: GROUND.uOrg }; loadSurfaces();
    this.sitting = new Sitting(this); this.talkcam = new TalkCam(this); this.graffiti = new Graffiti(this); this.papers = new Papers(this); this.art = new WallArt(this); this.ball = new Ball(this); this.nightDrive=new NightDrive(this.group,this.car); this.homes=new Homes(this,new URL('data/world/za/',document.baseURI).href); this.indoors=new Indoors(this); this.flow=new Flow(this); this.ko=new Knockout(this); this.aim=new Aim(this); this.eyes=new Eyes(this); this.travel=new Travel(this); this.roofs=new Roofs(this);this.roofHangouts=new RoofHangouts(this); this.driving = false; this.heightGen = 0; this.flora = new Flora(); this.grass = new GrassField(); this.blades = new GrassField(88, .22, true); this.group.add(this.grass.mesh, this.blades.mesh); this.pylons = new Pylons(this); this.group.add(this.pylons.group); this.places = new Places(); this.hug = new Hug(this); this.trespass = new Trespass(this); this.brawl = new Brawl(this); this.ramps = new Ramps(this); this.rig = new WorldRig(this); this.land = new Country(); this.wilds = new Wilds(this);   // heightGen is bumped whenever heightAt's answer can change (tile or wilds chunk loaded/unloaded), so height caches know they are stale
    this.tiles = new Squares(); this.origin = { x: 0, z: 0 }; this.frame = null; this.region = null; this.regionKey = null; this.tileList = [];
    this.edits = { roads: {}, assets: [] }; this.store = null; this.storeActive = false; this.storeStates={}; this.broken={}; this.door=null; this.storeState = null; this.coarse = new Map();
    this.stats = { loaded: 0, built: 0, unloaded: 0, cancelled: 0, lodSwaps: 0, rebases: 0, popIns: 0 }; this.t = { stream: 0, save: 0, env: 0, hud: 0 }; this.hidden = [];
    this.pitU = { uPit: { value: new THREE.Vector4(0, 0, 0, 0) }, uPitYaw: { value: 0 } }; this.msg = ''; this.windowNight=new WindowNightClock(); this.dayRate = MZ_DAY_RATE;   /* ordinary 60-minute day; the Edit toggle still fast-forwards. */ this.lastYaw = 0; this.props = new THREE.Group(); this.group.add(this.props); this.propMeshes = new Map();
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(240000, 240000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x03202c, roughness: 0.3, metalness: 0 }));
    sea.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSea;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = position.xz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSea;').replace('void main() {', 'void main() {\nif (dot(vSea, vSea) < 2.6e6) discard;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec2 q = vSea + uSeaOrg; float g = n0fbm(q * .0021) * .6 + n0fbm(q * .0007 + 4.) * .5; totalEmissiveRadiance += uDeep * (.62 + .6 * g) * smoothstep(-.10, .28, uSun.y); }').replace('varying vec2 vSea;', 'varying vec2 vSea; uniform vec2 uSeaOrg; uniform vec3 uDeep;'); sh.uniforms.uSeaOrg = this.seaOrg ||= { value: new THREE.Vector2() }; sh.uniforms.uDeep = this.ocean?.water.u.uDeep || { value: new THREE.Vector3(.004, .062, .115) }; meltIntoSky(sh, app.env.shared); };   // only out where the real sea ends: nearer in it showed through at the tide line
    sea.position.y = -0.4; sea.receiveShadow = false; this.sea = sea; this.group.add(sea);   // cheap far water, under the Gerstner ocean
    this.ocean = new GeoOcean(this); this.afloat = new Afloat(this); this.summit = new Summit(this); this.ranger = new Ranger(this); this.play = new StreetPlay(this); this.life = new Life(this); this.shell = new Shell(this); this.cape=new CapeLife(this); this.landmarks = new Set([...ICONS.keys(), ...hidden()]);   // OSM building ids replaced by authored assets (T4); the footprint and coordinates stay untouched
  }
  // ---------- coordinates ----------
  get sx() { return this.walker.x - this.origin.x; } get sz() { return this.walker.z - this.origin.z; }
  focus() { return this.god || (this.driving ? this.car : this.walker); }
  rebase(x, z) {                                   // the floating origin: everything global is double metres, everything on the GPU is relative to this
    if (this.rig && this.rig.on) this.rig.rebase(this.origin.x - x, this.origin.z - z);
    // The camera spring must stay in the same physical location.
    this.a.cam.target.x+=this.origin.x-x;
    this.a.cam.target.z+=this.origin.z-z;
    this.ocean?.water.wake.move(this.origin.x - x, this.origin.z - z); this.origin.x = x; this.origin.z = z; this.skies?.align(); this.grainU.uOrg.value.set(x, z);
    if(this.home) this.home.group.position.set(this.home.x-x,this.home.y,this.home.z-z); this.stats.rebases++;
    for (const t of this.tiles.values()) if (t.group) t.group.position.set(t.ox - x, 0, t.oz - z);
    this.horizon?.update(this); this.placeFar(); this.props.position.set(-x, 0, -z); this.wilds.rebase(); this.placeCountry();
  }
  get bree() { return BREE; }
  latLon(x = this.walker.x, z = this.walker.z) { return this.frame.toLatLon(x, z); }
  // ---------- heights ----------
  /* in a place with streets: one of the mapped cities, or a town out in the country */
  get inTown() { const f = this.focus(); return !!this.regionKey || !!this.tileAt(f.x, f.z)?.data?.town; }
  tileAt(x, z) { const T = this.T || 1000; return this.tiles.cell(Math.floor(x / T), Math.floor(z / T)); }
  streetAt(x, z) { return !!this.surfaceOn && [SURF.ROAD, SURF.PAVEMENT, SURF.PLAZA, SURF.APRON, SURF.PATH].includes(this.surface.classAt(x, z)); }
  heightAt(x, z) {
    const t = this.tileAt(x, z);
    if (t && t.hf) return t.hf.at(x - t.ox, z - t.oz);
    const coarse=this.horizon?.height(x,z); if(coarse!=null)return coarse;
    const wh = this.wilds.at(x, z); if (wh !== undefined) return wh;
    const k = Math.round(x / 80) + ',' + Math.round(z / 80); let h = this.coarse.get(k);
    if (h === undefined) { const p = this.frame.toLatLon(Math.round(x / 80) * 80, Math.round(z / 80) * 80); h = this.wilds.level(x, z, this.provider.demAt(p.lat, p.lon)); if (this.coarse.size > 20000) this.coarse.clear(); this.coarse.set(k, h); }
    return h;
  }
  /* a tile that has data but is still streaming in: until it lands, the ground under it is only the coarse terrain, with no carved roads, decks or ramps, so anything standing there would sink through them once it arrives */
  /* how many metres of world there are in this direction before a piece that has not arrived yet */
  openAhead(x, z, ux, uz, far, step = 24) { for (let d = Math.min(step, far); ; d = Math.min(far, d + step)) { if (this.tilePending(x + ux * d, z + uz * d)) { let a = Math.max(0, d - step), b = d; while (b - a > .5) { const m = (a + b) / 2; this.tilePending(x + ux * m, z + uz * m) ? b = m : a = m; } return a; } if (d >= far) return Infinity; } }
  tilePending(x, z) {
    if (!this.region) return false;
    const T = this.T || 1000, k = Math.floor(x / T) + '_' + Math.floor(z / T); if (!this.hasTile(k)) return !this.land.ready(x, z);
    const t = this.tiles.get(k); return !roadTileReady(t);
  }
  /* a square with streets of its own: a city tile, or anywhere in the country with something mapped on it */
  hasTile(k) { if (this.region?.tiles[k]) return true; if (!this.land.on) return false; const [x, z] = k.split('_'); return this.land.has(+x, +z); }
  /* the top of the dam, vlei or river over a spot, or null: asked several times a frame, so the last answer is kept for as long as you stand still */
  freshAt(x, z) {
    if (this.home) return this.home.waterAt?.(x, z) ?? null;
    const c = this.freshK ||= []; for (const q of c) if (q.g === this.heightGen && Math.abs(q.x - x) < .15 && Math.abs(q.z - z) < .15) return q.y;
    const list = this.regionKey && this.provider.lakes?.[this.regionKey]; if (list && this.lakesOf !== list) { this.lakesOf = list; this.lakes = new Lakes(list); }
    let y = list ? this.lakes.at(x, z) : null; if (y === null && !this.region?.tiles?.[Math.floor(x / (this.T || 1000)) + '_' + Math.floor(z / (this.T || 1000))]) y = this.wilds.freshAt(x, z) ?? null;
    const q = { x, z, y, g: this.heightGen }; if (c.length < 8) c.push(q); else c[this.freshN = ((this.freshN || 0) + 1) % 8] = q; return y;
  }
  /* whatever water is over a spot: fresh, or the sea with its waves */
  waterTop(x, z) { return this.freshAt(x, z) ?? this.ocean.heightAt(x, z); }
  /* walkable ground: terrain, never below the shallows, the floor of the store when inside it */
  /* the land as it is drawn, without the strips: what a fallen body lies on */
  drawnAt(x,z){const h=this.groundAt(x,z),t=this.tileAt(x,z);return t?.hf&&Math.abs(h-t.hf.at(x-t.ox,z-t.oz))<.02?t.hf.seen(x-t.ox,z-t.oz):h;}
  pavement(x,z,h){
    const t=this.tileAt(x,z);
    if(!t?.hf)return h;
    const lx=x-t.ox,lz=z-t.oz,low=Math.abs(h-t.hf.at(lx,lz))<.02?t.hf.seen(lx,lz):h;   // on a deck, a roof or a floor: that; on the land: the ground as it is drawn
    let y=low;
    // A rendered curb/road triangle can cross its owning tile boundary.
    // Match pedestrian/player support rather than dropping a limb at the seam.
    const near=nearbyDeckTiles(this.tiles,this.T||1000,x,z);if(!near.includes(t))near.push(t);
    for(const q of near){
      if(!q.roadMeshes?.length||(q!==t&&!roadTileReady(q)))continue;
      if(q.floorSource!==q.roadMeshes){q.floorSource=q.roadMeshes;q.floors=q.roadMeshes.map(m=>new StreetFloor(m.geometry));}
      for(const floor of q.floors)y=Math.max(y,floor.at(x-q.ox,z-q.oz,h,low));
    }
    return y;
  }
  /* asked a thousand times a frame, mostly for people who have hardly moved: the last answer is kept while they stand within a hand's breadth of it, further off within a step */
  actorFloor(x,z,actor){
    if(!actor||actor.loose)return this.floorOf(x,z,actor);
    const k=actor.floorK||={x:1e9,z:0,g:-1,n:0,h:0},w=this.walker,near=Math.abs(x-w.x)+Math.abs(z-w.z)<50?.05:.35;
    if(k.g===this.heightGen&&k.e===actor.ak&&k.b===actor.bk&&this.frameN-k.n<90&&Math.abs(x-k.x)<near&&Math.abs(z-k.z)<near)return k.h;
    k.h=this.floorOf(x,z,actor);k.x=x;k.z=z;k.g=this.heightGen;k.e=actor.ak;k.b=actor.bk;k.n=this.frameN;return k.h;
  }
  floorOf(x,z,actor){
    const sf=this.life?.stalls.inside(x,z);if(sf)return sf.y+.03;
    const h=this.heightAt(x,z);
    if(!actor)return h;
    const e=this.sim.edgeOf(actor);
    const base=e?.r.deck ? this.deckAt(x,z,h,h,e.way) : h;
    if(actor.kind!=='ped'||Math.hypot(x-this.walker.x,z-this.walker.z)>130)return base;
    return this.pavement(x,z,base);
  }
  deckAt(x,z,h,last,way,prefer,contact){
    const all=nearbyDeckTiles(this.tiles,this.T,x,z).map(t=>[t.decks,x-t.ox,z-t.oz]);
    return level(all,h,last,way,prefer,contact);
  }
  groundAt(x, z, last, prefer=null, contact=null) {
    const cb = this.summit?.cable?.at; if (cb && Math.hypot(x - cb.x, z - cb.z) < 2.6) return cb.y + .06;   // the floor of the cable car you ride
    const hm = this.home; if ((hm?.lobby || hm?.visit) && hm.groundAt && Math.abs(x - this.walker.x) < 3 && Math.abs(z - this.walker.z) < 3) return hm.groundAt(x, z);   // indoors the hill outside does not count
    let h = Math.max(this.heightAt(x, z), -1.2); { const c = this.cape?.floor(x, z, h); if (c != null) h = c; } const up = this.homes?.step(x, z, h); if (up != null) h = up; h += this.sim?.kit?.rise(x, z) || 0; const fl = this.stage?.floor(x, z, Number.isFinite(last) ? last : undefined); if (fl != null && fl > h) h = fl; const f = this.storeFrame, wet = this.freshAt(x, z); if (wet !== null && h < wet - 1.6) h = wet - 1.6;   // deep enough to swim or to lose a car in; diving reads the real bed
    if (!this.tileAt(x, z)) { const rs = this.wilds.surface(x, z); if (rs !== undefined && rs > h - 1.5) h = rs; }   // on a national road: the ribbon's own profile, so wheels sit on the asphalt
    if (f && this.storeActive) { const dx = x - f.cx, dz = z - f.cz, c = Math.cos(f.yaw), s = Math.sin(f.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < f.w / 2 && Math.abs(lz) < f.d / 2 && f.y > h) h = f.up ? f.y + upstairs(f.up, lx, lz, (last ?? this.walker.y) - f.y) : f.y; }
    const sf = this.life?.stalls.inside(x, z); if (sf && sf.y > h) h = sf.y; const mf = this.clutter?.floorAt(x, z); if (mf != null && mf > h) h = mf;
    const park=this.tileAt(x,z)?.skatePark?.sample(x,z);if(park&&park.y>h)h=park.y;
    const dk = Number.isFinite(last) ? this.deckAt(x,z,h,last,undefined,prefer,contact) : h, rp = this.ramps.list.length ? this.ramps.at(x, z, Number.isFinite(last) ? last : h) : null;
    const vd = this.venues.deckAt(x, z, Number.isFinite(last) ? last : undefined), top = rp != null && rp > dk ? rp : dk, best = vd != null && vd > top ? vd : top; if (this.roofs.map.size && last > best + 1) { const r = Math.max(this.roofs.at(x,z,last),this.roofHangouts?.floor(x,z,last)??-Infinity); if (r > best){if(contact)contact.way=null;return r;} } if(contact&&best>dk+.16)contact.way=null;return best;
  }
  // Outdoor pedestrian support only: use actual shallow authored pavement top triangles,
  // not guardrail sides, elevated decks, roofs, shops or the vehicle floor.
  walkGroundAt(x, z, last) {
    return this.shallowRoadTop(x,z,last,this.groundAt(x,z,last));
  }
  // Same proven near-tile curb contact, but retain elevated-road ownership
  // hints for bicycle physics. Cars keep their existing floor function.
  cycleGroundAt(x,z,last,prefer=null,contact=null){
    return this.wheelGroundAt(x,z,last,prefer,contact);
  }
  // Tires need the actual rendered tar, gravel and cobble top, not only
  // the pedestrian kerb strips. Keep ownership of raised decks from groundAt.
  wheelGroundAt(x,z,last,prefer=null,contact=null){
    const base=this.groundAt(x,z,last,prefer,contact),h=this.raisedPavementTop(x,z,last,base),raw=this.heightAt(x,z);
    if(this.home||this.storeActive||!Number.isFinite(last)||last<raw-.3||Math.abs(h-raw)>.02)return h;
    const t=this.tileAt(x,z);if(!t?.hf)return h;
    // Terrain is triangulated rather than bilinear. A bounded difference
    // where there is no authored ribbon is still genuine visible support.
    const seen=t.hf.seen?.(x-t.ox,z-t.oz);
    let top=Number.isFinite(seen)&&Math.abs(seen-raw)<.32?Math.max(h,seen):h;
    const near=nearbyDeckTiles(this.tiles,this.T||1000,x,z);if(!near.includes(t))near.push(t);
    for(const q of near){
      if(!q.roadMeshes?.length||(q!==t&&!roadTileReady(q)))continue;
      if(q.wheelFloorSource!==q.roadMeshes){q.wheelFloorSource=q.roadMeshes;q.wheelFloors=q.roadMeshes.map(m=>new StreetFloor(m.geometry,'wheel'));}
      for(const f of q.wheelFloors)top=Math.max(top,f.at(x-q.ox,z-q.oz,raw,h));
    }
    return top;
  }
  raisedPavementTop(x,z,last,h){
    if(this.home||this.storeActive||!Number.isFinite(last))return h;
    for(const t of nearbyDeckTiles(this.tiles,this.T||1000,x,z))if(roadTileReady(t))h=t.decks.pavementTop(x-t.ox,z-t.oz,last,h);
    return h;
  }
  shallowRoadTop(x,z,last,h){
    h=this.raisedPavementTop(x,z,last,h);
    const raw=this.heightAt(x,z); if(this.home||this.storeActive||!Number.isFinite(last)||last<raw-.3||Math.abs(h-raw)>.02)return h;
    const t=this.tileAt(x,z); if(!t?.hf||!Array.isArray(t.roadMeshes))return h;
    const near=nearbyDeckTiles(this.tiles,this.T||1000,x,z); if(!near.includes(t))near.push(t); let top=h;
    for(const q of near){if(!q.roadMeshes?.length||(q!==t&&!roadTileReady(q)))continue;if(q.walkFloorSource!==q.roadMeshes){q.walkFloorSource=q.roadMeshes;q.walkFloors=q.roadMeshes.map(m=>new StreetFloor(m.geometry,true));}for(const f of q.walkFloors)top=Math.max(top,f.at(x-q.ox,z-q.oz,raw,h));}
    return top;
  }
  skateParkNormal(x,z){return this.roofHangouts?.normal(x,z,this.walker.y)||this.tileAt(x,z)?.skatePark?.sample(x,z)?.normal||null;}
  curbGrinds(x,z,y,radius=8){
    if(this.home||this.storeActive||![x,z,y,radius].every(Number.isFinite)||radius<=0)return [];
    radius=Math.min(20,radius);const region=this.regionKey||'world',out=new Map();
    const add=hit=>{const old=out.get(hit.rail.id);if(!old||old.d2>hit.d2)out.set(hit.rail.id,hit);};
    for(const t of nearbyDeckTiles(this.tiles,this.T||1000,x,z,radius+16)){
      if(!roadTileReady(t))continue;
      if(t.curbSource!==t.roadMeshes){t.curbSource=t.roadMeshes;t.curbIndex=new CurbIndex(t.roadMeshes,t.ox,t.oz,region);}
      for(const hit of [...t.curbIndex.near(x,z,y,radius),...t.decks.grindNear(x-t.ox,z-t.oz,y,radius,t.ox,t.oz,region)])add(hit);
      for(const rail of t.skatePark?.near(x,z,y,radius)||[])add({rail,d2:Math.min(...rail.pts.map(p=>(p[0]-x)**2+(p[1]-z)**2))});
    }
    for(const rail of this.roofHangouts?.rails(x,z,y,radius)||[])add({rail,d2:Math.min(...rail.pts.map(p=>(p[0]-x)**2+(p[1]-z)**2))});
    return [...out.values()].sort((a,b)=>a.d2-b.d2).slice(0,24).map(h=>h.rail);
  }
  roadAt(x, z) { return this.graph.nearest(x, z, 30, true) || this.wilds.roadAt(x, z, 30); }
  /* the solid things round a spot, asked for many times a frame: kept until you have moved */
  near(x, z) { const k = this.nearK; if (k && k.n === this.nearN && Math.abs(k.x - x) < 1.5 && Math.abs(k.z - z) < 1.5) return k.list; return (this.nearK = { x, z, n: this.nearN, list: this.life.boxes(x, z) }).list; }
  /* what a drop does to you: four metres is nothing, seven hurts, from ten you do not land on your feet (v: how fast you came down) */
  landed(v) {
    const P = this.a.player; if (v < 14.5 || !P || this.home || this.walker.swimming || performance.now() < (this.softT || 0)) return; const w = this.walker; P.hp -= Math.round((v - 14.5) * 9); P.hurtT = 2.5; this.a.camera.userData.shake = Math.min(1, v * .04); this.a.fx?.play?.('hurt', .9);
    if ((v > 18.8 || P.hp <= 0) && P.state !== 'dead') { P.pos.set(w.x - this.origin.x, w.y + .05, w.z - this.origin.z); P.startDown({ x: Math.sin(w.yaw), z: Math.cos(w.yaw) }, 2 + w.speed * .4, P.hp <= 0); }
  }
  brink(x, y, z, dx, dz) { return this.roofs.brink(x, y, z, dx, dz); }
  grip(x, y, z, dx, dz, reach) { return this.roofs.grip(x, y, z, dx, dz, reach); }
  /* how far over the floor you are */
  high(w) { return w.y - this.groundAt(w.x, w.z, w.y); }
  topAt(x, z, y) { return topAt(this.near(x, z), x, z, y); }
  roofSupport(x,z,y){if(this.home||this.storeActive)return -Infinity;const h=this.roofHangouts?.floor(x,z,y);return Math.max(this.roofs?.support?.(x,z,y)??-Infinity,h!=null&&h<=y+.12?h:-Infinity);}
  roofLanding(x,y,z){
    return !this.home&&!this.storeActive&&(this.roofs?.landing?.(x,y,z)||this.roofHangouts?.landing(x,y,z))&&this.traversalHeadroom(x,y,z);
  }
  roofMantle(x,y,z,dx,dz,reach){
    const original=this.roofs?.mantle?.(x,y,z,dx,dz,reach),extra=this.roofHangouts?.mantle(x,y,z,dx,dz,reach),m=extra&&(!original||extra.d<original.d)?extra:original;
    return m&&!ahead(this.near(x,z),x,z,y,dx,dz,m.d)&&this.roofLanding(m.to.x,m.to.y,m.to.z)?m:null;
  }
  barrierSupport(x,z,y){return this.home||this.storeActive?-Infinity:barrierSupport(this.tiles,this.T||1000,x,z,y);}
  barrierLanding(x,y,z){
    return !this.home&&!this.storeActive&&!this.bi.inside(x,z)&&this.traversalHeadroom(x,y,z)&&barrierLanding(this.tiles,this.T||1000,x,y,z,MOTION.mantle.headroom);
  }
  traversalHeadroom(x,y,z){
    // Ground-level resolve() sees the barrier/roof itself as a wall. Test
    // only the actual destination head-space and a loaded neighboring deck.
    if(this.near(x,z).some(b=>{
      const dx=x-b.c[0],dz=z-b.c[2],q=b.q,a=Math.atan2(2*(q[3]*q[1]+q[0]*q[2]),1-2*(q[1]*q[1]+q[0]*q[0])),c=Math.cos(a),s=Math.sin(a);
      return Math.abs(dx*c-dz*s)<b.h[0]+.24&&Math.abs(dx*s+dz*c)<b.h[2]+.24&&b.c[1]+b.h[1]>y+.02&&b.c[1]-b.h[1]<y+MOTION.mantle.headroom;
    }))return false;
    for(const t of nearbyDeckTiles(this.tiles,this.T||1000,x,z))if(roadTileReady(t))
      for(const [dx,dz] of [[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]])
        if(!t.decks.headroom(x-t.ox+dx,z-t.oz+dz,y+.025,y+MOTION.mantle.headroom))return false;
    return true;
  }
  barrierMantle(x,y,z,dx,dz,reach){
    if(this.home||this.storeActive||Math.abs(this.walkGroundAt(x,z,y)-y)>.28)return null;
    const m=barrierMantle(this.tiles,this.T||1000,x,y,z,dx,dz,reach,MOTION.mantle.minLow,MOTION.mantle.vault,MOTION.mantle.headroom);
    if(!m||ahead(this.near(x,z),x,z,y,dx,dz,m.d)||!this.barrierLanding(m.to.x,m.to.y,m.to.z))return null;
    return m;
  }
  clear(x, z) { return !this.resolve(x, z, .34, null).moved; }
  resolve(x, z, rad, skip,atY) {
    const tr = this.trains?.push(x, z, rad, atY??((this.driving||this.carCoasting) ? this.car.y : this.walker.y)); if (tr) { const q = this.walls(tr.x, tr.z, rad, skip,atY); q.moved = true; return q; } return this.walls(x, z, rad, skip,atY);
  }
  walls(x, z, rad, skip,atY) {
    const y=atY??((this.driving||this.carCoasting)?this.car.y:this.walker.y);
    const leg = this.pylons.push(x, z, rad), r = this.bi.resolve(leg ? leg.x : x, leg ? leg.z : z, rad, this.storeActive && this.store ? this.store.id : skip, y); if (leg) r.moved = true;
    for(const wt of nearbyDeckTiles(this.tiles,this.T,r.x,r.z)){const wall=wt.decks.push(r.x-wt.ox,r.z-wt.oz,y,rad);
      if(wall){r.x=wall[0]+wt.ox;r.z=wall[1]+wt.oz;r.moved=true;}}
    const kiosk=this.play.contracts.collider;
    if(kiosk){
      const hit=boxPush(r.x,r.z,rad,kiosk,atY??this.walker.y);
      if(hit)Object.assign(r,hit,{moved:true});
    }
    this.cape?.push(r, rad, y); this.precincts?.push(r, rad, y); this.life.push(r, rad); if (this.roofs.map.size && !this.driving && !this.carCoasting) this.roofs.push(r, y, rad);if(!this.driving&&!this.carCoasting)this.roofHangouts?.push(r,y,rad);
    if (this.storeActive) { const ox = this.origin.x, oz = this.origin.z; for (const b of this.storeBoxes()) { const o = boxPush(r.x - ox, r.z - oz, rad, b, this.walker.y); if (o) { r.x = o.x + ox; r.z = o.z + oz; r.moved = true; } } }
    return r;
  }
  /* the building at this spot, for shots and for eyes: the shop you can walk into is a room with walls and shelves (shopWalls), and your own flat is no solid block either */
  solidAt(x, z) { const b = this.bi.inside(x, z); return b && (this.home && !this.home.visit || this.storeActive && b.id === this.store?.id && this.inStore(.5, x, z)) ? null : b; }
  /* what stands in the open shop, in region metres. Looked up a few times a second */
  shopWalls(x, z, r) { const f = this.storeActive && this.storeFrame; if (!f || Math.hypot(f.cx - x, f.cz - z) > r + 20) return []; const T = this.sim.time, c = this.shopW; if (c && c.id === this.store.id && Math.abs(T - c.t) < .4 && c.ox === this.origin.x && c.oz === this.origin.z) return c.list; const list = this.storeBoxes().filter(b => b?.c && b.h && b.q).map(b => ({ c: [b.c[0] + this.origin.x, b.c[1], b.c[2] + this.origin.z], h: b.h, q: b.q })); this.shopW = { id: this.store.id, t: T, ox: this.origin.x, oz: this.origin.z, list }; return list; }
  storeBoxes() { const E = this.a.entities; if (!E.recs.has('geo.store')) return []; const rt = E.rt.get('geo.store'); const out = rt.colliders(); if (this.door && this.door.hp > 0) out.push(this.door.box); return out; }

  // ---------- lifecycle ----------
  async open(o = {}) {
    if (this.loading) return { ok: false, msg: 'Already loading' };
    this.loading = true; this.ready = false; this.profile = o.profile === 'leviathan' ? LEVIATHAN : null; this.say(this.profile ? 'Loading LEVIATHAN…' : 'Loading Mzanzi…');
    try {
      const a = this.a, saved = o.resume ? Storage.load() : null, launch=gameProfile(), local=!!launch&&launch.mode!=='online'&&!a.online&&!this.profile;
      if(this.surfaceOn&&this.clutterOn!==false){const stage=this.stage ||= new Stage(this,new URL('data/world/za/',document.baseURI).href);const request=stage.kit.load();request.catch(()=>{if(stage.kit.ready===request)stage.kit.ready=null;});}
      const man = await this.provider.getManifest(); await this.provider.getNational(); await this.wilds.ensureRoads(); await this.land.open();
      this.manifest = man;
      // Reload/Resume is a separate startup path from a fresh chosen city.
      // Use the saved region's authored apartment only when it actually exists.
      const newChapter=local&&canStartChapter(launch,o,saved)&&man.regions?.johannesburg?.tiles?.[CHAPTER_HOME.tile];
      const storyHome=!!(local&&launch.mode==='story'&&o.homeResume&&saved?.region===CHAPTER_HOME.region&&chapterData(this.life)&&this.life.data.me.deeds?.some(d=>d.k===CHAPTER_HOME.region+':'+CHAPTER_HOME.id));
      const apartment=local&&!storyHome?resumeApartment(o,launch,saved,man):null, atHome=!!apartment||storyHome;
      let lat=o.lat,lon=o.lon,region=o.region;
      if(saved&&lat==null){lat=saved.lat;lon=saved.lon;}
      if(!Number.isFinite(lat)||!Number.isFinite(lon)){lat=o.arrivalLat;lon=o.arrivalLon;}
      if(!Number.isFinite(lat)||!Number.isFinite(lon)){lat=START.lat;lon=START.lon;}
      if(newChapter||storyHome){const R=man.regions[CHAPTER_HOME.region];({lat,lon}=new RegionFrame(R.zone,R.e0,R.n0).toLatLon(CHAPTER_HOME.x,CHAPTER_HOME.z));region=CHAPTER_HOME.region;}
      if(apartment){const R=man.regions[apartment.region],door=toWorld(apartment.home,0,1.3);({lat,lon}=new RegionFrame(R.zone,R.e0,R.n0).toLatLon(door.x,door.z));region=apartment.region;}
      if(local){this.startupPending={apartment,storyHome:storyHome||!!newChapter,started:0};this.waking=atHome?1:0;this.curtain(true,atHome?'Waking up at home':'Preparing your character');}
      if(!this.active)this.enter();
      if(local)this.a.bchars?.beginStartup?.();
      if(saved){this.edits=saved.edits||this.edits;this.storeStates=saved.storeStates||{};this.broken=saved.broken||{};this.storeState=saved.storeState||null;}
      await this.setFrame(lat,lon,region);
      if (this.profile) { a.name = this.profile.name; a.env.set({ time: this.profile.time }); a.ui.brand(); }
      if (saved && saved.actors && saved.actors[this.regionKey]) this.sim.load(saved.actors[this.regionKey]);
      this.drawEdits();
      if (saved && saved.time != null) a.env.set({ time: saved.time });
      this.windowNight=new WindowNightClock(saved?.windowNight,a.env.p.time);this.nightfall({scrub:true});
      if (saved && saved.car && this.region && !o.mzanziArrival) { Object.assign(this.car, { x: saved.car.x, z: saved.car.z, y: saved.car.y ?? this.heightAt(saved.car.x,saved.car.z), yaw: saved.car.yaw }); if (saved.car.cls) this.car.setClass(saved.car.cls); this.car.cargoId=validCargoId(saved.car.cargoId)?saved.car.cargoId:null; this.car.setHue(saved.car.hue ?? 0.58); if (Number.isFinite(saved.car.col)) this.car.bodyMat.color.setHex(saved.car.col); if (saved.car.style) applyStyle(this.car, saved.car.style); }
      if(o.mzanziArrival)this.car.cargoId=null;
      if (saved && saved.yaw != null && !o.mzanziArrival) this.walker.yaw = saved.yaw;
      this.driving = !!(saved && saved.car && saved.car.driving && this.region && !atHome && !o.mzanziArrival); this.toKerb = !!apartment && !!saved; this.toBed = 0;
      if(saved?.car?.visible===false&&chapterHere(this)){this.car.root.visible=false;this.driving=false;}
      if (!saved && !this.profile) a.cam.yaw = this.walker.yaw + Math.PI + .19;
      materialsFor(a);   // the shops' painted materials, made now and not as you walk up to the first door
      this.ready = true; this.say(this.profile ? this.profile.hint : (this.region ? this.region.name : 'South Africa') + ' · Q gear · L dispatch · K bike · Y fly · F use · M map');
      if(newChapter&&!storyStart(this)){this.startupPending.storyHome=false;this.say('The family home could not be prepared. Existing progress was not reset.',4500);}
      if(local)await this.waitStartup();
    } catch (e) { this.say('Could not open the world: ' + e.message, 8000); this.ready = false; this.loading = false; this.endStartup(true); this.leave(); return { ok: false, msg: e.message }; }
    this.loading = false; return { ok: true, msg: 'World open' };
  }
  enter() { this.brawl.attach(this.a.scene); this.aim.bind();
    const a = this.a, s = a.scene;
    // The streamed host takes presentation ownership before local drawFrame can
    // run again. Restore native lower-body masks and the original near plane.
    a.walkView?.leave(); if(a.cabNear!==undefined){cameraNear(a.camera,a.cabNear);a.cabNear=undefined;a.player.root.visible=true;}
    a.session && a.session.enter('geo'); this.group.visible = true; this.hidden = [];
    const keep = new Set([...(a.envChildren || []), this.group, a.character.root, a.entities.group]);
    for (const c of s.children) if (!keep.has(c)) { this.hidden.push([c, c.visible]); c.visible = false; }
    this.entHidden = []; a.entities.rt.forEach((rt, id) => { this.entHidden.push([rt.object, rt.object.visible]); rt.object.visible = false; });
    if (a.bchars) { a.bchars.skins = ['young_african', 'young_african', 'middleage_african', 'young_african', 'young_caucasian', 'middleage_african', 'young_african', 'young_asian', 'middleage_african', 'middleage_caucasian']; a.bchars.cast = CAST; a.bchars.want = CAST.length; this.wardrobe = bodies(CAST, i => makeLook(i + 1, 11, a.bchars.skins, CAST[i])); a.bchars.colour = (ac, slot) => dye(this.wardrobe[ac.face], ac.faceId, slot); }   // roughly who lives here
    this.saved = { far: a.camera.far, near: a.camera.near, fog: a.scene.fog && a.scene.fog.density, fogColor:a.scene.fog?.color.clone(), shadow: a.env.sun.shadow.camera.right, time: a.env.p.time, mode: a.mode, post: a.post && { on: a.post.on, strength: a.post.strength, threshold: a.post.threshold, radius: a.post.radius, vignette: a.post.vignette, grain: a.post.grain, grade: a.post.grade, ao: a.post.ao, bounce: a.post.bounce, crisp: a.post.crisp, lens: a.post.lens, sun: a.post.sun }, tone: a.renderer.toneMapping }; a.renderer.toneMapping = FILM;
    if (this.look) this.applyGrade();
    this.prevName = a.name; a.name = 'MZANZI'; a.ui.brand();
    if (a.mode !== 'explore') a.setMode('explore');
    a.env.sky.material.uniforms.uCape.value=1;a.env.setRegionalSky(this.regionKey,a.renderProfile!=='legacy'); a.env.glow = 0.10; a.env.nightInterior = false; a.env.suiteLocal=false;
    a.camera.far = 140000; a.camera.near = 0.4; a.camera.updateProjectionMatrix();
    const sc = a.env.sun.shadow.camera; sc.left = -76; sc.right = 76; sc.top = 76; sc.bottom = -76; sc.updateProjectionMatrix();
    a.env.fogHeld = true; a.env.set({ time: 16.25, cloud: 0.42, wind: 0.4 }); a.character.root.visible = true; a.cam.dist = 5.4; a.cam.pitch = 0.105;
    this.rig.enter(); this.mode = 'play'; this.god = null; this.shell.enter(); this.life.enter(); this.play.enter(); this.buildHud(); document.getElementById('ui').dataset.geo = '1'; this.hud.hidden = false; this.setMode('play', true);
  }
  /* the region's film grade and air (identity.js), through the shared post pipeline */
  /* the air pass (src/core/airpass.js): thin haze by day, thick and low round sunrise and sunset, thicker still in rain. The floor follows the ground you are on. */
  breathe(dt) {
    const suiteLocal=!!this.home?.isSuite,interior=suiteLocal?this.home.isInside(this.walker.x,this.walker.z,this.walker.y):!!(this.home || this.indoors?.H || this.storeActive);
    const env = this.a.env;env.setRegionalSky(this.regionKey,this.a.renderProfile!=='legacy'); if (env.nightInterior !== interior||!!env.suiteLocal!==suiteLocal) { env.nightInterior = interior;env.suiteLocal=suiteLocal;env.glow=interior&&!suiteLocal ? .9 : .10;env.set({}); }
    this.home?.updateLighting?.(env.day);
    (this.daylight ||= new Daylight(this)).update(dt); if (this.a.post) (this.skies ||= new Skies(this)).update(dt);
    this.town ??= 0; { const q = this.tileAt(this.x, this.z)?.data, k = 1 - Math.exp(-dt * .5), S = this.a.env.shared; this.town += ((q && (!q.country || q.town) ? 1 : 0) - this.town) * k; (S.uTown ||= { value: 0 }).value = this.town; if (this.look && this.film) gradeAt(this.look, this.a.env.day, this.film, k); GROUND.uFlood.value = this.regionKey === 'capetown' ? 1 : 0; if (this.dark > .1) { const f = this.focus(); (this.lampWin ||= new LampWindow()).update(this, f.x, f.z); } }
    { const P = this.a.post, E = this.a.env, up = E.lightDir.y; if (P) { const S = this.sunRay ||= { dir: E.lightDir, k: 0 }; S.k = this.home || this.indoors?.H ? 0 : .62 * E.day * smooth01((up - .02) / .1) * (1 - smooth01((E.p.cloud - .5) / .4)); P.sun = S;
      /* a camera that comes close to somebody becomes a portrait lens; through your own eyes, in a car, from above and with a gun up everything stays sharp */
      const L = this.lens ||= { focus: 2, amount: 0 }, c = this.a.camera.position, w = this.walker, o = this.origin, d = Math.hypot(c.x + o.x - w.x, c.y - w.y - 1.5, c.z + o.z - w.z), want = this.driving || this.god || (this.aim?.out?.[0] || 0) > .2 || d < 1 || this.eyes?.k > .5 ? 0 : smooth01((2.9 - d) / 1.1); L.amount += (want - L.amount) * Math.min(1, dt * 4); L.focus = Math.max(.5, d); P.lens = L.amount > .02 ? L : null; } }
    const P = this.a.post; if (!P) return; if (this.god?.high || this.airOff) { P.air = null; return; }
    const A = this.air ||= { sun: new THREE.Vector3(), light: [0, 0, 0], haze: [0, 0, 0], density: 0, floor: 0, height: 120, shafts: 0 }, e = this.a.env, up = e.shared.uSun.value.y, day = e.day, f = this.focus(), t = e.p.time, wet = this.climate.fog(), tint = this.look?.air?.color || [1, 1, 1];
    A.sun.copy(e.shared.uSun.value).normalize(); const gold = Math.exp(-((up / .24) ** 2)) * smooth01((up + .1) / .12), dawn = t > 4.5 && t < 9.5 ? Math.sin((t - 4.5) / 5 * Math.PI) : 0, clear = clamp(1.6 - wet * .6, 0, 1);
    const g = this.groundAt(f.x, f.z); if (Number.isFinite(g)) { const want = Math.max(0, g - 12); A.floor += Math.abs(want - A.floor) > 400 ? want - A.floor : (want - A.floor) * Math.min(1, dt * .25); }
    A.density = (.00021 + .00105 * gold + .00055 * dawn) * (.55 + .45 * wet) * (this.look?.air?.density ?? 1); A.height = 170 - 70 * gold - 60 * dawn;
    const k = day * (1 - gold * .55), L = [1.3 * gold + .34 * k, .56 * gold + .33 * k, .15 * gold + .3 * k], H = [.02 + .25 * k + .25 * gold, .028 + .38 * k + .16 * gold, .05 + .56 * k + .12 * gold]; for (let i = 0; i < 3; i++) { A.light[i] = L[i] * tint[i] * clear; A.haze[i] = H[i] * tint[i] * (1 - .42 * (e.gloom || 0) * day); }
    { const t2 = 1.05 + .75 * day * (1 - gold); if (Math.abs(t2 - P.threshold) > .02) P.set({ threshold: t2 }); }   // at noon a white wall is white, not a lamp
    A.shafts = clear * (.25 * day + .75 * gold) * smooth01((up + .04) / .1); P.air = interior ? null : scaleFog(A); P.mirror = this.mirrorOff || interior ? 0 : 1;   // by day too: water left in the hollows of the road, and the sheen of worn tar seen along it
    /* dust and sea air the sun shows up in (src/core/sunbeampass.js): thickest when it is low, next to nothing at noon, gone under cloud */
    { const B = this.beam ||= { light: [0, 0, 0], density: 0, reach: 74, sun: e.sun, dir: new THREE.Vector3() }, over = 1 - smooth01((e.p.cloud - .5) / .35), low = smooth01((up - .015) / .07), k = over * low * (1 - clamp((e.gloom || 0) * 2, 0, 1)); B.dir.copy(e.lightDir); B.density = k * (.0009 * day + .0042 * gold + .0016 * dawn) * (this.look?.air?.density ?? 1) * (e.p.fogAmount ?? 1); const S = e.sun.color, q = .085 * e.sun.intensity; B.light[0] = S.r * q; B.light[1] = S.g * q; B.light[2] = S.b * q; P.beam = interior || B.density < 1e-4 || !e.sun.castShadow ? null : B; }
    (this.drift ||= new Drift(this)).update(dt, !interior && !this.god && this.floraOn !== false && e.day > .02 && this.a.renderProfile !== 'legacy' && !!this.a.graphicsFine?.() && !!this.a.fine && this.shell.filmMotion);
  }
  /* the street in the paint of the cars, drawn just before the picture (main.js) */
  mirrorStreet(p) { (this.streetCube ||= new StreetCube(this)).update(p.full && !p.shed && !this.god && !this.home && !this.indoors?.H && !this.storeActive && !!this.ready && !this.switching, this.a.perfLevel || 0); }
  /* what moves by itself, for the motion blur (src/core/motionpass.js): your car, you, and the traffic round you, each a box standing on the ground */
  movers() {
    const L = this.moverList ||= []; L.length = 0; const c = this.car, D = c?.mesh?.userData.model?.dims; if (c?.root?.visible && D) { const s = c.mesh.scale, h = D.H * s.y * .5; L.push({ key: 'mine', m: c.root.matrixWorld, c: [0, h + .05, 0], h: [D.W * s.x * .5 + .16, h, D.L * s.z * .5 + .14] }); }
    const r = this.a.character?.root; if (r?.visible && !this.driving) L.push({ key: 'me', m: r.matrixWorld, c: [0, .98, 0], h: [.6, .94, .6] });
    const T = this.sim?.moving; if (T?.length) { T.sort((a, b) => a.d - b.d); for (const t of T) { if (L.length >= 10) break; L.push(t); } } return L;
  }
  applyGrade() { const P = this.a.post; if (!P) return; P.set({ on: true, strength: 0.3, threshold: 1.05, radius: 0.72, vignette: 0.2, grain: 0.01, bounce: 1, crisp: .45, grade: gradeAt(this.look, this.a.env.day, this.film ||= {}), ao: 0.85 }); }
  /* how much grass belongs here: 0 none, under 0.5 a mown lawn, 1 veld */
  grassKind(x, z) {
    const h = this.heightAt(x, z); if (h < 2.4 || this.inStore(1, x, z) || this.life.stalls.near(x, z, 3.6)) return 0; const t = this.tileAt(x, z);
    if (!t || !t.data) return this.region || this.wilds.surface(x, z) !== undefined || this.wilds.townBusy(x, z) ? 0 : 0.8;
    if (!grassGroundReady(t)) return 0; if (this.surfaceOn && (!this.surface.tileFor(x,z)||!this.surface.vegetationOk(x,z,0.35))) return 0; const L = t.land; if (!L) return 0; const k = L.g[Math.min(L.n - 1, Math.floor((z - t.oz) / LAND_CELL)) * L.n + Math.min(L.n - 1, Math.floor((x - t.ox) / LAND_CELL))];
    if (k === KIND.beach || k === KIND.water || k === KIND.rock) return 0; if (Math.abs(this.heightAt(x + 1.5, z) - h) + Math.abs(this.heightAt(x, z + 1.5) - h) > 1.7) return 0;
    const yard = this.stage?.yardAt(x, z); if (yard) { const s = (yard.l.seed || 1) % 97 / 97; return s < .1 ? .62 : s < .5 ? .14 : .3; }   /* people mow their yards. One in ten does not */
    return k === KIND.built ? 0.18 : k === KIND.pitch ? 0.45 : k === KIND.park ? 0.49 : k === KIND.residential ? 0.42 : 1;
  }
  street() {
    this.shell.computer.close(false); this.shell.tv.stand(false);
    if(!this.home) return;
    if(this.home.lobby) return this.homes.out(true);
    Object.assign(this.walker,this.home.returnTo);
    Object.assign(this.a.cam,this.home.camera||{});
    this.a.camera.near=.4; this.a.camera.updateProjectionMatrix();
    this.home.dispose(); this.home=null; this.homes.wall();
    this.hud.querySelector('#ghome').textContent='Home';
  }
  /* at the start: up to your own flat as soon as the building stands, and your car waits outside the door */
  /* black until you are in your own room, in your own clothes: no half-built street and no bare figure first */
  curtain(on, text='Waking up at home') {
    if(on){
      if(!this.veil){const e=this.veil=document.createElement('div');e.setAttribute('role','status');e.style.cssText='position:fixed;inset:0;z-index:40;background:#060708;color:#fff;display:grid;place-items:center;font:600 17px system-ui,sans-serif;transition:opacity .9s;pointer-events:auto';document.body.appendChild(e);}
      if(this.veil.textContent!==text)this.veil.textContent=text;
      const status=document.getElementById('core-startup-status');if(status)status.textContent=text;
    }else if(this.veil){const e=this.veil;this.veil=null;e.style.opacity=0;e.style.pointerEvents='none';setTimeout(()=>e.remove(),950);}
  }
  async waitStartup(){
    const gate=this.startupPending;if(!gate)return;
    gate.started=performance.now();
    while(this.active&&this.startupPending===gate){
      this.wakeAtHome(0);
      const home=gate.storyHome?!!(this.home&&this.indoors.H?.I.id===CHAPTER_HOME.id):!gate.apartment||!!(this.home&&!this.home.lobby&&!this.home.visit&&!this.home.parking&&this.regionKey===gate.apartment.region),state=startupStatus(this.a,home,gate.started,performance.now());
      const room=home?roomAssetStatus(this.home):{ready:true}; const draw=home&&room.ready?roomDrawStatus(this.home,this):{ready:room.ready};
      this.curtain(true,!home?(gate.storyHome?'Preparing your family home…':'Preparing your apartment…'):!room.ready?'Furnishing your room… ('+(room.total-room.pending)+'/'+room.total+')':!draw.ready?'Rendering your room…':!state.human?'Preparing your character…':state.waiting.length?'Preparing nearby people…':'Finishing the scene…');
      if(room.ready&&draw.ready&&(state.ready||state.expired||state.failed&&home)){
        if(room.timedOut||room.failed)this.say("Some room furnishings are unavailable right now. Your room is safe to use.",5000);
        if(!home)this.say((gate.storyHome?'Your family home':'Your apartment')+' could not load in time. You can enter when the assets are ready; your save is intact.',6000);
        if(!state.human||state.fallbackWaiting.length)this.a.bchars?.finishStartup?.(state);
        if(!state.human)this.say('Human assets are unavailable right now. Using the basic character for this session.',6000);
        this.endStartup();break;
      }
      await new Promise(r=>setTimeout(r,50));
    }
  }
  coverRoomReveal(room){if(!this.active||this.home!==room||this.startupPending)return;this.startupPending={apartment:null,storyHome:false,started:0};this.curtain(true,'Preparing your room…');return this.waitStartup();}
  endStartup(cancel=false){
    if(this.startupPending){if(cancel)cancelRoomDraw(this.home);if(this.startupPending.apartment&&(!this.home||this.home.lobby))this.lift=0;this.startupPending=null;this.waking=0;this.toBed=0;this.a.input?.releaseWalk?.();}
    this.curtain(false);if(cancel)this.toKerb=false;
  }
  wakeAtHome(dt) {
    const g=this.startupPending;
    if(g?.storyHome&&!this.home&&!this.driving){
      const I=ownedStoryHouse(this);
      if(I&&this.indoors.deeds.owns(I)){
        if(this.indoors.kit.ok&&(this.indoors.furn.ok||g.started>0&&performance.now()-g.started>=ROOM_ASSET_LIMIT))this.indoors.go(I,{woke:true,furnFallback:!this.indoors.furn.ok});
        else if(!g.houseWarm){g.houseWarm=true;this.indoors.kit.load().catch(()=>{});this.indoors.furnish().catch(()=>{});}
      }
    }
    if(g?.apartment&&(!this.home||this.home===this.homes.L)&&!this.driving&&this.homes.L?.key===g.apartment.region)this.homes.wakeFlat();
    if(this.toKerb&&this.home&&!this.driving){if(this.life.toKerb(this.home.returnTo||this.walker))this.toKerb=false;}
  }
  upstairs() {
    if (this.home) return; // preserve the current suite and exact street return point
    const h=suite(this);
    if(!h) { if(this.regionKey==='capetown'&&!this.lift) { this.lift=this.waking?120:25; if(!this.waking)this.say('Waiting for the lift',2500); } return; }   // the block is still streaming in: update() asks again until it is there
    this.lift=0;
    if(this.storeActive) this.deactivateStore();
    if(this.launch.root.visible)this.launch.toggle(this.walker);
    this.home=h; this.group.add(h.group);
    h.returnTo={...this.walker};
    const c=this.a.cam;
    h.camera={pitch:c.pitch,yaw:c.yaw,dist:c.dist};
    this.a.camera.near=.06; this.a.camera.updateProjectionMatrix();
    c.yaw=h.angle+Math.PI-.38; c.pitch=.08;
    Object.assign(this.walker,{x:h.x-3*Math.sin(h.angle),z:h.z-3*Math.cos(h.angle),y:h.y,vx:0,vy:0,vz:0});
    this.hud.querySelector('#ghome').textContent='Street';
    this.say('16 on Bree · ' + this.a.input.geoLabels().secondary + ' or Street to take the lift down',3500);
    if(!this.startupPending)this.coverRoomReveal(h);
  }
  leave() { this.streetCube?.dispose(); this.streetCube = null; this.drift?.dispose(); this.drift = null; this.skate.leave(); const incomplete=!!this.startupPending; this.endStartup(true); this.life.daily.law.endGrip(); this.aim.give(); if (this.fov0) { this.a.camera.fov = this.fov0; this.a.camera.updateProjectionMatrix(); } this.ko.clear(); this.indoors.stations.clear(); finishDoor(this); this.abandonedCar=false; this.radio.dispose(); this.life.leave(); this.shell.leave(); this.play.leave(); if (this.reticle) this.reticle.hidden = true; this.tour.stop(); if (this.police) { this.police.dispose(); this.police = null; } if (this.law) { this.law.dispose(); this.law = null; } if (this.kickBtn) { this.kickBtn.remove(); this.kickBtn = null; } this.rig.leave(); this.brawl.holster(); if (this.audio) this.audio.stop(); if (this.lev) { this.lev.dispose(); this.lev = null; }
    const a = this.a; this.eyes?.bare(false); a.viewGesture?.cancel(); a.shaderWarm?.stop(); if(!incomplete)this.save(); this.street(); this.homes.leave(); this.exitGod(true); this.climate?.leave(); this.climate = null; this.umbrellas?.leave(); this.umbrellas = null; this.unloadAll(); this.wilds.reset(); if (this.prompting) this.closePrompt(); if (this.prevName) a.name = this.prevName; this.group.visible = false; a.session && a.session.leave('geo'); this.ready = false;
    for (const [c, v] of this.hidden) c.visible = v; this.hidden = []; for (const [o, v] of this.entHidden || []) o.visible = v; this.entHidden = [];
    this.daylight?.leave(); this.skies?.leave(); if(a.bchars)a.bchars.soak=0; if (a.post) a.post.air = null;
    a.env.fogHeld = false; if (this.saved) { a.env.sky.material.uniforms.uCape.value=0;a.env.setRegionalSky(null,false); a.env.glow = 0; a.env.nightInterior = false; a.env.suiteLocal=false; a.renderer.toneMapping = this.saved.tone; if (this.saved.post) a.post.set(this.saved.post); if (this.saved.fogColor) a.scene.fog.color.copy(this.saved.fogColor); a.camera.far = this.saved.far; a.camera.near = this.saved.near; a.camera.updateProjectionMatrix(); const sc = a.env.sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.updateProjectionMatrix(); a.env.set({ time: this.saved.time }); }
    if (this.storeActive) this.deactivateStore();
    a.character.root.rotation.x=a.character.root.rotation.z=0;
    a.character.root.position.copy(a.player.pos); if (this.hud) this.hud.hidden = true; this.summit.dispose(); this.ranger.dispose(); const ui = document.getElementById('ui'); if (ui) delete ui.dataset.geo;
    if (this.far) { this.group.remove(this.far); this.far.geometry.dispose(); this.far.material.dispose(); this.far = null; }
    this.driving = false; this.car.root.visible = false;
  }
  /* V cycles what your vehicle is (every class in vehclasses.js): same Car, different class, so handling and weight are the real differences you feel. */
  cycleClass(id) {
    if (this.life.rides.on) return false;
    const order = CLASS_ORDER, next = id || order[(order.indexOf(this.car.clsId) + 1) % order.length];
    if (!this.car.setClass(next)) return false; this.say(this.car.cls.name + ' · ' + this.car.cls.drive.toUpperCase() + ' · ' + Math.round(this.car.cls.mass) + ' kg', 3500); return true;
  }
  close() { if(this.a.online){void this.a.online.leave();return {ok:true,msg:"Leaving private game"};} if (!this.active) return { ok: true, msg: 'Not in the world' }; this.leave(); this.a.ui.toast('Back on the island'); this.a.ui.brand(); return { ok: true, msg: 'Left the world' }; }

  /* choose the region for a coordinate (or none: coarse relief), build its frame, place the player and wait for the ground under them */
  /* a spawn must be on dry land: if the requested point is at sea (DEM below ~1 m), walk outward in rings to the nearest point at least 3 m up. Cape Town's own start (Company's Garden) is the fallback inside the Cape Town frame. */
  landPoint(lat, lon) {
    const dem = (a, b) => { const h = this.provider.demAt(a, b); return Number.isFinite(h) ? h : -50; };
    if (dem(lat, lon) >= 1) return { lat, lon, moved: 0 };
    const mLat = 1 / 111320, mLon = 1 / (111320 * Math.cos(lat * Math.PI / 180));
    for (let r = 150; r <= 12000; r += 150) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, la = lat + Math.sin(a) * r * mLat, lo = lon + Math.cos(a) * r * mLon; if (dem(la, lo) >= 3) return { lat: la, lon: lo, moved: r }; }
    return { lat: START.lat, lon: START.lon, moved: -1 };
  }
  async setFrame(lat, lon, regionKey) {
    this.skate.stop(true);
    finishDoor(this); this.abandonedCar=false;
    if(!this.switching)this.play.route=null;
    this.play.close(); this.play.cancel(); this.play.destination=null;
    this.police?.dispose(); this.police=null;
    this.law?.dispose(); this.law=null;
    this.tour.stop();
    Object.assign(this.walker,{vx:0,vy:0,vz:0,speed:0,m:null,c:null}); this.roofs.map.clear();
    this.street();
    if(this.launch.root.visible)this.launch.toggle(this.walker);
    this.walker.swimming=false;this.walker.swim=0;
    this.brawl.holster();
    Object.assign(this.car,{speed:0,lat:0,air:false,vy:0,steer:0,pitch:0,roll:0,rise:0});
    // The national DEM misses narrow coastal roads. Check the streamed tile first.
    const detailed=this.regionAtLL(lat,lon), cape=this.manifest.regions[detailed], bounds=cape?.bbox;
    let land;
    if(bounds && lat>=bounds[0] && lon>=bounds[1] && lat<=bounds[2] && lon<=bounds[3]){
      const {x,z}=new RegionFrame(cape.zone,cape.e0,cape.n0).toLocal(lat,lon);
      const T=cape.tile,i=Math.floor(x/T),j=Math.floor(z/T);
      const data=await this.provider.tile(detailed,i+'_'+j).catch(()=>null);
      if(data && new HeightField(data).at(x-i*T,z-j*T)>.1) land={lat,lon};
    }
    land ??= this.switching ? {lat,lon} : this.landPoint(lat,lon); if (land.moved) { lat = land.lat; lon = land.lon; this.spawnMoved = land.moved; this.say('That spot is at sea · moved to the nearest land', 4000); } else this.spawnMoved = 0;
    const man = this.manifest; if (this.storeActive) this.deactivateStore(); this.shell.cards.length = 0; this.shell.cardT = 0; this.unloadAll(); this.wilds.reset(); this.disposeCountry(); this.coarse.clear();
    let key = regionKey && man.regions[regionKey] ? regionKey : this.regionAtLL(lat, lon, EDGE);   // the same edge frameCheck uses, or a place just outside it (Cape Town airport) loads twice
    if (key && regionKey === undefined) { /* inside a detailed region */ }
    this.regionKey = key || null; KEEP.taken = taken(this.regionKey); this.region = key ? man.regions[key] : this.land.on ? COUNTRY : null;
    this.look = identityOf(this.regionKey, lat, lon); plates.region = key || provinceOf(lat, lon); setLand(this.look.ground); setRock(rockOf(lat, lon)); this.dressRock(rockOf(lat, lon)); uSoil.value.fromArray(this.look.ground.soil); this.flora.style = this.look.trees; this.flora.wildStyle = rockOf(lat, lon) === 'berg' && this.provider.demAt(lat, lon) > 900 ? 'berg' : this.look.trees; this.grass.key = this.blades.key = ''; if (this.saved) this.applyGrade();
    this.summit.clear(); this.summit.active = false; this.summit.trail = null; this.summit.cells = null;
    if (key) { this.frame = new RegionFrame(this.region.zone, this.region.e0, this.region.n0); this.T = this.region.tile; this.tileList = Object.keys(this.region.tiles).map(k => { const [tx, tz] = k.split('_').map(Number); return { key: k, tx, tz }; }); }
    else { const z = zoneOf(lon), p = fromLatLon(lat, lon, z); this.frame = new RegionFrame(z, Math.round(p.e / 1000) * 1000, Math.round(p.n / 1000) * 1000); this.T = 1000; this.tileList = []; }
    this.ocean.water.u.uDeep.value.fromArray(lon > 28 ? [.012, .075, .095] : [.004, .062, .115]); this.ocean.water.u.uClear.value.fromArray(lon > 28 ? [.5, .13, .17] : [.52, .075, .055]);   // the Atlantic is clear and cold, the east coast greener with sand in it
    this.land.style = key ? { capetown: 'westcape', durban: 'eastcoast' }[key] || 'wild' : biomeAt(lat, lon); this.land.setFrame(this.frame, key ? (tx, tz) => !!man.regions[key].tiles[tx + '_' + tz] : null);
    await this.venues.prime(lat, lon).catch(() => {});
    this.metroBounds=null;
    if(key==='durban'||key==='johannesburg'){
      const xs=this.tileList.map(t=>t.tx),zs=this.tileList.map(t=>t.tz);
      this.metroBounds={w:Math.min(...xs)*this.T,e:(Math.max(...xs)+1)*this.T,
        n:Math.min(...zs)*this.T,s:(Math.max(...zs)+1)*this.T};
    }
    if(this.region?.horizon)await this.loadHorizon(this.region);
    await this.summit.setRegion(this.regionKey); this.walker.cliffs = this.summit.active; this.ranger.reset(this.regionKey);
    this.life.setFrame();
    const p = this.frame.toLocal(lat, lon); await Promise.all([this.land.load(p.x, p.z), this.provider.relief.load(lat, lon)]); this.coarse.clear(); this.walker.x = this.car.x = p.x; this.walker.z = this.car.z = p.z;   /* the ground is loaded round whichever of the two you are in */ this.rebase(Math.round(p.x / 1000) * 1000, Math.round(p.z / 1000) * 1000);
    this.buildFar(); { const now = this.sim?.time || 0; this.sim = new Sim(this.graph); this.sim.time = now; }   /* the clock runs on: a dozen parts of the game wait for a moment on it, and would wait for hours if it began again at nought */
    this.sim.bodies = this.wardrobe; if (this.wardrobe && this.a.bchars) { this.sim.extras = this.extras ||= new Extras(this.a.bchars, this.wardrobe); this.sim.group.add(this.extras.group); } const capeCrowd=key==='capetown'&&!this.profile;
    const city=key&&!this.profile; this.sim.maxActors=capeCrowd?8200:city?7400:3000; this.sim.caps={car:city?130:64,ped:capeCrowd?240:city?220:60};
    this.sim.scheduled=capeCrowd; if (this.profile) { this.sim.maxActors = Math.max(1650,this.profile.population.maxActors); this.sim.caps = { car: this.profile.population.maxCarsPerTile, ped: this.profile.population.maxPedsPerTile }; } this.group.add(this.sim.group);
    for (const id of Object.keys(this.edits.roads)) if (this.edits.roads[id].closed) this.graph.closed.add(+id);
    if (this.region) {
      this.say('Streaming ' + this.region.name + '…');
      await this.pickStore(p.x, p.z);
      this.stream(true); const t0 = performance.now();
      while (performance.now() - t0 < 25000) { const t = this.tileAt(p.x, p.z); if (!this.hasTile(Math.floor(p.x/this.T)+'_'+Math.floor(p.z/this.T)) || (t && t.hf && !t.jobs && !t.later)) break; await new Promise(r => setTimeout(r, 50)); this.runJobs(30); this.stream(false); if (!this.tileAt(p.x, p.z) && performance.now() - t0 > 8000) break; }
      if(this.switching)this.wilds.update(p.x,p.z,8);
      // stand on the nearest street, with the car parked beside
      const sp = this.profile ? this.streetSpawn(p) : null, r = sp || this.graph.nearest(p.x, p.z, 400, true);
      if (sp) { const e = sp.edge, half = carriageWidth(e.r) / 2, hx = sp.hx, hz = sp.hz, lx = hz, lz = -hx;   // face the junction, car on the left lane (South Africa drives on the left), you on the pavement
        this.car.x = sp.x + lx * half * 0.5; this.car.z = sp.z + lz * half * 0.5; this.car.yaw = Math.atan2(hx, hz); this.car.setHue(0.58);
        this.walker.x = sp.x + lx * (half + 2.5); this.walker.z = sp.z + lz * (half + 2.5); this.walker.yaw = this.car.yaw; }
      else if (r) { const e = r.edge, dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, half = carriageWidth(e.r) / 2;
        this.car.x = r.x + nx * half * 0.5; this.car.z = r.z + nz * half * 0.5; this.car.yaw = Math.atan2(dx, dz); this.car.setHue(0.58);
        this.walker.x = r.x + nx * (half + .94); this.walker.z = r.z + nz * (half + .94); this.walker.yaw = this.car.yaw; }
      else { this.car.x = p.x + 4; this.car.z = p.z + 4; }
      { const c = this.car, s = clearOfRails((x, z) => this.tileAt(x, z), c.x, c.z, c.yaw, (x, z) => !!this.graph.nearest(x, z, 7, true)); if (s) { const f = this.walker; f.x += s.x - c.x; f.z += s.z - c.z; c.x = s.x; c.z = s.z; } }   // never parked on a level crossing
      this.car.root.visible = true; this.car.y = this.groundAt(this.car.x, this.car.z); this.walker.y = this.groundAt(this.walker.x, this.walker.z);
    } else {                                       // open country: generated ground and the national roads, with your car parked on the nearest road if there is one
      this.wilds.update(p.x, p.z, 90); this.walker.y = this.groundAt(p.x, p.z);
      const r = this.wilds.roadAt(p.x, p.z, 900);
      if (r) { const e = r.edge, dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L; this.car.x = r.x + nx * 3; this.car.z = r.z + nz * 3; this.car.yaw = Math.atan2(dx, dz); }
      else { this.car.x = p.x + 4; this.car.z = p.z + 4; this.car.yaw = this.walker.yaw; }
      this.car.setHue(0.58); this.car.root.visible = true; this.car.y = this.groundAt(this.car.x, this.car.z);
    }
    this.rebase(Math.round(this.walker.x / 1000) * 1000, Math.round(this.walker.z / 1000) * 1000);
  }
  /* LEVIATHAN: start in a street, 28 m short of the nearest signalised junction, facing it, so lights, queues and cross traffic are the first thing you see. */
  streetSpawn(p) {
    let best = null; const S = this.sim.signals;
    for (const n of this.graph.nodes.values()) { if (n.edges.size < 3 || Math.abs(n.x - p.x) > 700 || Math.abs(n.z - p.z) > 700) continue; const d = Math.hypot(n.x - p.x, n.z - p.z); if ((!best || d < best.d) && S.info(n).on) best = { n, d }; }
    if (!best) return null;
    const rank = c => ({ primary: 3, secondary: 2, tertiary: 1 }[c] || 0), n = best.n;
    const e = [...n.edges].filter(e => e.cls.car && e.len > 12).sort((a, b) => rank(b.c) - rank(a.c) || b.len - a.len)[0]; if (!e) return null;   // OSM segments are short: use the longest of the biggest road
    const o = e.a === n ? e.b : e.a, L = Math.hypot(o.x - n.x, o.z - n.z), ux = (o.x - n.x) / L, uz = (o.z - n.z) / L;
    const d = Math.min(28, L * 0.85); return { edge: e, x: n.x + ux * d, z: n.z + uz * d, hx: -ux, hz: -uz };
  }
  unloadAll() { this.roofHangouts?.drop();this.minds?.clearLabels(); this.ball?.clear(); this.crash?.clear(); this.trains?.clear(); this.graffiti?.clear(); this.papers?.clear(); this.art?.clear(); this.stage?.clear(); this.trespass.clear(); this.smash?.d.clear(); this.cover?.clear(); this.lives?.clear(); this.clutter?.clear(); this.cape.clear();this.precincts?.clear();this.horizon?.dispose(); this.horizon=null; this.sunField?.dispose(); this.sunField=null; for (const k of [...this.tiles.keys()]) this.unloadTile(k); this.group.remove(this.sim.group); this.sim.dispose(); }

  // ---------- the nearest store becomes the one accessible interior (LOD 3) ----------
  // Cache eligible footprints with their tile. Only one fitted interior is live.
  shops(d,hf,t=null){
    const T=d.size,ox=d.tx*T,oz=d.tz*T,out=new Map();
    const cand = new Map();
    /* only real shops and places to eat are drawn as walk-in buildings. Offices, warehouses, flats and houses all have an inside of their own behind their front door (indoors.js), with a reception, a lift and rooms, not an empty hall */
    for(const b of d.buildings){ const kind=eats(b.am,sourceBusinessName(b)); if(kind)cand.set(b.id,{b,name:displayBuildingName(b,'amenity:'+kind),kind,k:'amenity:'+(b.am||kind)}); }
     for (const b of d.buildings) if (b.shop && /supermarket|convenience|general|kiosk|clothes|bakery/.test(b.shop) || b.am === 'marketplace' || b.am === 'fuel' || /\b(?:kwik|super)?spar\b/i.test(sourceBusinessName(b))) cand.set(b.id, { b, name: displayBuildingName(b,'shop:convenience'),k:b.am==='fuel'?'amenity:fuel':'shop:'+(b.shop||'convenience') });
      for (const p of d.pois) { if (!/^(shop:(supermarket|convenience|general|kiosk|bakery|clothes)|amenity:(fuel|restaurant|cafe))/.test(p.k) && !/\b(?:kwik|super)?spar\b/i.test(sourceBusinessName(p))) continue;
        const px = ox + p.x / 10, pz = oz + p.z / 10; for (const b of d.buildings) { if (!pointIn(px - ox, pz - oz, b.p)) continue; cand.set(b.id, { b, poi:p, k:p.k, name: p.n || displayBuildingName(b,p.k),kind:/^amenity:(restaurant|cafe|fast_food)$/.test(p.k)?eats(p.k.split(':')[1]):null }); } }
      for (const { b, name, kind, k, poi } of cand.values()) { if (!kind && b.am !== 'fuel' && isGrocery(k, poi?.sourceName || poi?.n || sourceBusinessName(b))) continue;   /* a supermarket keeps its building; you go in by its door (grocer.js) */ const pts = b.p.map(v => v / 10), n = pts.length / 2; if (n < 4) continue; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += pts[k * 2]; cz += pts[k * 2 + 1]; } cx = cx / n + ox; cz = cz / n + oz;
        const area = polyArea(pts); if (area < 60 || area > 1500 || b.k==='roof' || b.h>13 || this.landmarks.has(b.id)) continue; let lo = 1e9, hi = -1e9; for (let k = 0; k < n; k++) { const hh = hf.at(Math.min(T, Math.max(0, pts[k * 2])), Math.min(T, Math.max(0, pts[k * 2 + 1]))); lo = Math.min(lo, hh); hi = Math.max(hi, hh); }
        if(hi-lo>2.8)continue; if (!kind && area > 24 * 16 * 1.25) continue;   /* a room much smaller than its building would leave the rest of it open to the sky: those are entered by their front door instead (indoors.js) */
        const obb=roomIn(pts,orientedBox(pts));
        if(kind && (Math.min(obb.w,obb.d)<8 || Math.max(obb.w,obb.d)<11 || hi-lo>1.3))continue;
        cx = obb.x + ox; cz = obb.z + oz; const st = b.station && t?.stations?.find(s => s.id === b.station);
        out.set(b.id,{id:b.id,poiId:poi?.id,k,hours:shopHours({...poi,id:poi?.id??b.id,k,n:name,kind,station:!!st||b.am==='fuel'}),kind,face:st?{x:st.x+ox,z:st.z+oz}:null,livery:st?liveryOf(st.name)?.[0]:undefined,height:b.h,name:name||kind||'Store',cx,cz,ox,oz,obb,area,shop:b.shop||'shop'});
      }
    return out;
  }
  async pickStore(){
    this.store=null;
  }
  nearestStore(x,z,limit=Infinity,openOnly=false){
    let best;
    for(const t of this.tiles.values())for(const shop of t.shops?.values()||[]){
      const d=Math.hypot(shop.cx-x,shop.cz-z);
      if(!shop.failed && d<limit && (!openOnly || isShopOpen(shop,this.a.env.p.time))){best=shop;limit=d;}
    }
    return best;
  }
  // A loaded visit can finish or exit after closing; no new entry from street.
  activeShopVisit() { return this.storeActive && this.inStore(.1) ? this.store.poiId??this.store.id : null; }
  activateStore(resumeInside=false) {
    const a = this.a, S = this.store; propModels(a);   // real chairs, tables and sofas, fetched the first time a shop is near
    if (!S || this.storeActive || (!resumeInside&&!isShopOpen(S,a.env.p.time)) || !a.entities.prefabs.has('retail.convenience')) return;
    this.rebase(S.cx, S.cz);                                   // the store sits at the scene origin, well inside the entity registry's ±1000 m
    const road = this.graph.nearest(S.cx, S.cz, 80, true), to = S.face || road, yaw = squareTo(S.obb, to ? Math.atan2(to.x - S.cx, to.z - S.cz) : 0);
    const deep = Math.abs(Math.cos(yaw - (Math.PI / 2 - S.obb.a))) > .7, W = deep ? S.obb.d : S.obb.w, D = deep ? S.obb.w : S.obb.d;   // the room fills the real walls: width along the front, depth behind it
    const w = clamp(W, 8, S.kind ? 20 : 24), d = S.kind ? clamp(D, 11, 24) : clamp(D, 6, 16);
    const door = d / 2 + 1.6, y = this.heightAt(S.cx + Math.sin(yaw) * door, S.cz + Math.cos(yaw) * door);   // the entrance is level with the street
    this.storeFrame = { cx: S.cx, cz: S.cz, yaw, w, d, y: y + 0.02, up: S.kind ? flight(w, clamp(S.height||7,6.5,13), d) : null };
    this.pitU.uPit.value.set(0, 0, w / 2 + 0.4, d / 2 + 0.4); this.pitU.uPitYaw.value = yaw;
    try {
      const spec = { prefab: 'retail.convenience', id: 'geo.store', parameters: { width: w, depth: d, height: 3, seed: Math.abs(S.id) % 1000, front: 'glass', sign: S.name === 'Store' ? 'SHOP' : S.name, accent: '#' + (S.livery ?? [0x1d4f91, 0x7a2430, 0x245a3c, 0x2b2f36, 0xa8541f][Math.abs(S.id) % 5]).toString(16).padStart(6, '0') }, position: [0, y + 0.02, 0], rotation: [0, yaw, 0], tags: ['building', 'osm'] };
      if(S.kind){
        spec.prefab='district.building';
        spec.parameters={size:[w,clamp(S.height||7,6.5,13),d],kind:S.kind,enterable:true,seed:Math.abs(S.id)%1000,models:true,goods:S.kind==='shop'?sells(S.shop,S.name):''};
      }
      const state=this.storeStates[S.id]||this.storeState; if(state)spec.state=structuredClone(state); this.storeState=null;
      a.entities.create(spec); this.storeActive = true; this.buildDoor(S,w,d,yaw,y+0.02);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 4, d + 0.8), new THREE.MeshStandardMaterial({ color: 0x8a8680, roughness: 0.9 })); fl.position.set(0, y + 0.02 - 2, 0); fl.rotation.y = yaw; fl.receiveShadow = true; this.group.add(fl); this.storeFloor = fl; if (!S.kind) { const m = new THREE.Mesh(dressShop({ w, d, h: 3, col: S.livery ?? [0x1d4f91, 0x7a2430, 0x245a3c, 0x2b2f36, 0xa8541f][Math.abs(S.id) % 5], seed: Math.abs(S.id) % 100003 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 })); m.name = 'shop back'; m.position.set(0, y + .02, 0); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; this.group.add(m); this.storeBack = m; } for (const t of this.tiles.values()) if (t.shopMesh && t.shops?.has(S.id)) this.drawShops(t, S.id);
      (this.shopfolk ||= new ShopFolk(this)).come(); this.say(S.name + (S.kind?' · F to interact':' · walk in, F to use the door and shelves'));
    } catch (e) { this.say('Store interior unavailable: ' + e.message, 4000); this.store.failed = true; }
  }
  /* are you in the shop itself (or this spot, region metres)? A shop is built once you are near it; that says nothing about the street round it */
  inStore(pad = .3, x = this.walker.x, z = this.walker.z) { const f = this.storeActive && this.storeFrame; if (!f) return false; const dx = x - f.cx, dz = z - f.cz, c = Math.cos(f.yaw), s = Math.sin(f.yaw); return Math.abs(dx * c - dz * s) < f.w / 2 + pad && Math.abs(dx * s + dz * c) < f.d / 2 + pad; }
  deactivateStore() {
    const a = this.a; if (!this.storeActive) return; this.shopfolk?.go();
    try { this.storeStates[this.store.id]=structuredClone(a.entities.get('geo.store').state); a.entities.remove('geo.store'); } catch {}
    this.disposeDoor();
    if (this.storeFloor) { this.group.remove(this.storeFloor); this.storeFloor.geometry.dispose(); this.storeFloor.material.dispose(); this.storeFloor = null; } if (this.storeBack) { this.group.remove(this.storeBack); this.storeBack.geometry.dispose(); this.storeBack.material.dispose(); this.storeBack = null; }
    this.pitU.uPit.value.set(0, 0, 0, 0); this.storeActive = false; for (const t of this.tiles.values()) if (t.shopMesh && t.shops?.has(this.store.id)) this.drawShops(t, null);
  }

  // ---------- far relief and sea ----------
  /* One file of the far country, kept for the next visit. A dropped connection is tried again at once, twice. */
  async backdrop(spec,kind='json'){
    const provider=this.provider,kept=(provider.backdrops ||= new Map()).get(spec.sha256);if(kept)return kept;
    const data=await insist(async()=>{const r=await fetch(provider.base+spec.file+'?v='+spec.sha256.slice(0,8));if(!r.ok)throw Error(spec.file+' '+r.status);return r[kind]();});
    provider.backdrops.set(spec.sha256,data);return data;
  }
  /* The real mountains and the far city. If they cannot be fetched the country's own coarse hills stand in, and we keep asking until the real ones come. */
  async loadHorizon(region,late=0){
    const part=(spec,kind)=>spec?this.backdrop(spec,kind).catch(e=>{console.warn(e);return null;}):null;
    try{
      const [data,peaks,blocks]=await Promise.all([this.backdrop(region.horizon),part(region.peaks),part(region.blocks,'arrayBuffer')]);
      if(this.region!==region||this.horizon)return;
      this.horizon=new Horizon(data,peaks,blocks,this.regionKey);this.group.add(this.horizon.mesh);if(this.horizon.blocks)this.group.add(this.horizon.blocks.mesh);
      this.sunField?.dispose();this.sunField=new SunField(...this.horizon.box(),(x,z)=>this.horizon.fineAt(x,z));this.sunField.use();this.sunField.update(this.a.env.lightDir,true);
      if(late)this.buildFar();
    }catch(e){
      console.warn('Using national relief for now',e);
      setTimeout(()=>{if(this.region===region&&!this.horizon)this.loadHorizon(region,late+1);},Math.min(60,4*2**late)*1000);
    }
  }
  buildFar() {
    const fo = this.focus(), fx = fo.x, fz = fo.z;
    if (this.far) { this.group.remove(this.far); this.far.geometry.dispose(); this.far.material.dispose(); }
    const N = 160, step = 750, half = N * step / 2, pos = [], col = [], idx = [], c = new THREE.Color(), n1 = N + 1, hs = new Float32Array(n1 * n1);
    // national relief is 0.025 degrees (about 2.7 km): sampled with a cubic, on a 750 m mesh, so the far hills are smooth rather than faceted at the data's own spacing
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const p = this.frame.toLatLon(fx + i * step - half, fz + j * step - half); hs[j * n1 + i] = this.provider.demCubic ? this.provider.demCubic(p.lat, p.lon) : this.provider.demAt(p.lat, p.lon); }
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = j * n1 + i, x = i * step - half, z = j * step - half, h = hs[k];
      const gx = (hs[j * n1 + Math.min(N, i + 1)] - hs[j * n1 + Math.max(0, i - 1)]) / (step * (Math.min(N, i + 1) - Math.max(0, i - 1))), gz = (hs[Math.min(N, j + 1) * n1 + i] - hs[Math.max(0, j - 1) * n1 + i]) / (step * (Math.min(N, j + 1) - Math.max(0, j - 1)));
      { const sl = Math.min(1.2, Math.hypot(gx, gz) * 1.6), rocky = sl > .16; landColor(h, sl, '', c, rocky ? x + fx : NaN, z + fz); } pos.push(x, Math.max(h, -80), z); col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = tileMaterial({ side: THREE.DoubleSide, rough: 1 }); m.userData.u.uFade.value = 1; this.farHole = new THREE.Vector4(1e9, 1e9, -1e9, -1e9);
    const prev = m.onBeforeCompile; m.onBeforeCompile = sh => { prev(sh); sh.uniforms.uHole = { value: this.farHole }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uHole;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vWP.x>uHole.x&&vWP.z>uHole.y&&vWP.x<uHole.z&&vWP.z<uHole.w) discard;'); };
    if(this.horizon){
      const apply=m.onBeforeCompile;
      const keys=[...this.horizon.fields.keys()].map(k=>k.split('_').map(Number));
      const xs=keys.map(a=>a[0]),zs=keys.map(a=>a[1]);
      const rect=new THREE.Vector4(Math.min(...xs),Math.min(...zs),Math.max(...xs)+1,Math.max(...zs)+1).multiplyScalar(1000);
      m.onBeforeCompile=sh=>{
        apply(sh);sh.uniforms.uRegion={value:rect};sh.uniforms.uAnchor=this.grainU.uOrg;
        sh.fragmentShader='uniform vec4 uRegion; uniform vec2 uAnchor;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvec2 regionPt=vWP.xz+uAnchor; if(all(greaterThan(regionPt,uRegion.xy))&&all(lessThan(regionPt,uRegion.zw))) discard;');
      };
    }
    m.customProgramCacheKey = () => this.horizon?'geo-far-region':'geo-far';
    this.far = new THREE.Mesh(g, m); this.far.frustumCulled = false; this.far.position.set(-this.origin.x + fx - fx, -4, -this.origin.z); this.far.userData.cx = fx; this.far.userData.cz = fz; this.far.userData.hole = this.farHole;   // the fragment shader discards inside farHole (world x0,z0,x1,z1); the Rust renderer cuts those triangles instead (rsrender.js farGeometry)
    // vertices are relative to the player's start; keep the mesh anchored there
    this.far.position.set(fx - this.origin.x, -4, fz - this.origin.z); this.far.userData.anchor = { x: fx, z: fz };
    this.group.add(this.far);
  }
  /** the stone of this part of the country: its tint, how much of the scrub is fynbos, and where mountain ground starts. Only the Cape rises out of the sea; inland, height above sea level says nothing. */
  dressRock(kind) { GROUND.uRock.value.set(...({ cape: [1, 1, 1, 1], berg: [.74, .72, .7, .1], escarp: [1.12, .86, .7, .35] }[kind])); GROUND.uHigh.value.set(...(this.regionKey === 'capetown' ? [110, 230] : [1e5, 2e5])); }
  surfaceTex() { const i = GROUND.uSurfC.value.image; return { w: i.width, layers: i.depth }; }
  placeFar() { if (this.far) this.far.position.set(this.far.userData.anchor.x - this.origin.x, -4, this.far.userData.anchor.z - this.origin.z); }

  // ---------- streaming ----------
  rectDist(t, x, z) { const T = this.T, dx = Math.max(t.tx * T - x, 0, x - (t.tx + 1) * T), dz = Math.max(t.tz * T - z, 0, z - (t.tz + 1) * T); return Math.hypot(dx, dz); }
  /* how near a square is to you, or to where you will be in the next seconds: streets are dressed before you can see them, not when you arrive */
  /* the shade beneath your own car: it fades as the wheels leave the ground */
  underMine(u) { const c = this.car; if (!c?.root?.visible || c.bike || !c.mesh) { this.airK = 0; return; } const D = c.mesh.userData.model?.dims; if (!D) return; this.airK = (this.airK || 0) + ((c.air ? .6 : 0) - (this.airK || 0)) * .25; const f = this.focus(); const q = this.underQ ||= new THREE.Quaternion(), e = this.underE ||= new THREE.Euler(), p = this.underP ||= new THREE.Vector3(); q.setFromEuler(e.set(0, c.yaw, 0)).multiply((this.underL ||= new THREE.Quaternion()).setFromEuler(e.set(...c.lean(), 'ZXY'))); e.order = 'XYZ'; p.set(c.x - this.origin.x, c.y, c.z - this.origin.z);   /* where it is now: the drawn car is moved there later in the frame, and at speed a frame is metres */ u.add(p, q, D.W * c.mesh.scale.x, D.L * c.mesh.scale.z, Math.hypot(c.x - f.x, c.z - f.z), this.airK); }
  nearing(t) { let d = Infinity; for (const p of this.lead || [this.focus()]) d = Math.min(d, this.rectDist(t, p.x, p.z)); return d; }
  stream(first) {
    const f = this.focus(); if (this.god && this.god.high) return;
    { const v = this.god ? 0 : this.tour.mode ? this.tour.speed || 0 : this.driving ? this.car.speed : 0; this.leadV = leadSpeed(this.leadV || 0, v, .25); this.lead = leadPoints(f.x, f.z, f.yaw, this.leadV); }
    const fill = () => { this.horizon?.update(this); this.wilds.update(f.x, f.z, first ? 60 : 3); if (this.farHole) { const r = this.region?.horizon && !this.horizon ? covered(this.tiles, f.x, f.z, this.T) : 4400; this.farHole.set(f.x - r - this.origin.x, f.z - r - this.origin.z, f.x + r - this.origin.x, f.z + r - this.origin.z); } };
    if (!this.region) { fill(); return; }
        if (this.land.on && Math.hypot(f.x - (this.landAt?.x ?? 1e9), f.z - (this.landAt?.z ?? 1e9)) > 900) { this.landAt = { x: f.x, z: f.z }; this.land.load(f.x, f.z); const q = this.frame.toLatLon(f.x, f.z); this.provider.relief.load(q.lat, q.lon).then(n => { if (n) { this.coarse.clear(); this.heightGen++; if (this.far) this.buildFar(); } }); }
    const want = streamCandidates(this.tileList,this.land,f,this.lead,BUDGET.loadRadius).map(t => ({ ...t, d: this.nearing(t), here:this.rectDist(t,f.x,f.z) })).filter(t => t.d < BUDGET.loadRadius).sort((a,b)=>a.d-b.d || a.here-b.here); // equal prediction: start the nearer tile first, not manifest insertion order
    want.length=Math.min(want.length,BUDGET.maxTiles); const wantKeys = new Set(want.map(t => t.key)); let fetching = 0; for (const t of this.tiles.values()) if (t.state === 'loading') fetching++;
    for (const t of want) { if (this.tiles.has(t.key)) continue; if (fetching >= BUDGET.maxFetch + (Math.abs(this.leadV) > 15 ? 2 : 0)) break; this.startLoad(t); fetching++; }
    for (const [k, t] of [...this.tiles]) {
      const d = this.rectDist(t, f.x, f.z);
      if (t.state === 'loading' && !wantKeys.has(k)) { t.abort.abort(); this.tiles.delete(k); this.surface.removeTile(k); this.stats.cancelled++; continue; }
      if (t.state !== 'loading' && d > BUDGET.unloadRadius && !wantKeys.has(k)) this.unloadTile(k);
    }
    while (this.tiles.size > BUDGET.maxTiles) { let far = null, fd = -1; for (const t of this.tiles.values()) { const d = this.rectDist(t, f.x, f.z); if (!wantKeys.has(t.key) && d > fd) { fd = d; far = t; } } if (!far) break; if (far.state === 'loading') { far.abort.abort(); this.tiles.delete(far.key); this.surface.removeTile(far.key); } else this.unloadTile(far.key); }
    for (const t of this.tiles.values()) if (t.state === 'ready' || t.state === 'building') { this.applyLod(t, this.nearing(t)); if (t.porch) { const f = this.focus(); tendPorches(t, f.x - t.ox, f.z - t.oz); } }
    fill();
  }
  startLoad(t) {
    const rec = { key: t.key, tx: t.tx, tz: t.tz, ox: t.tx * this.T, oz: t.tz * this.T, state: 'loading', abort: new AbortController(), t0: performance.now(), lod: '', mats: [], meshes: [], terr: {}, jobs: null };
    this.tiles.set(t.key, rec);
    const source = this.region.tiles[t.key] ? this.provider.tile(this.regionKey, t.key, rec.abort.signal) : Promise.all([
      this.reliefFor(t),
      canonicalNeighbors(t.tx,t.tz,this.region.tiles,async (key,signal)=>{
        const data=await this.provider.tile(this.regionKey,key,signal);return data?new HeightField(data):null;
      },rec.abort.signal)
    ]).then(([,neighbors]) => rec.abort.signal.aborted ? null : this.land.tile(t.tx, t.tz, { field: (x, z, n) => stitchCountryField(this.wilds.field(x, z, n),this.T,neighbors), road: (x, z) => this.wilds.roadY(x, z), level: w => this.wilds.waterY(w) }));
    source.then(data => { if (!data || this.tiles.get(t.key) !== rec) return; rec.prep = this.initTile(rec, data); }).catch(e => { if (this.tiles.get(t.key) === rec) { this.tiles.delete(t.key); this.say('Tile ' + t.key + ' failed: ' + e.message, 4000); } });
  }
  /* a square the detailed data only half covers: the country's own record of it, and which side of the line a spot is on (a flat map of the corners is good to a few centimetres over a kilometre) */
  edgeOf(t, at) {
    const [s, w, n, e] = this.region.bbox, T = this.T, L = (x, z) => this.frame.toLatLon(t.ox + x, t.oz + z), a = L(0, 0), b = L(T, 0), c = L(0, T), d = L(T, T); if ([a, b, c, d].every(p => p.lat > s && p.lat < n && p.lon > w && p.lon < e) || !this.land.on || !this.land.ready(t.ox + T / 2, t.oz + T / 2, T)) return null;
    const land = this.land.tile(t.tx, t.tz, { field: (x, z, n) => { const g = new Float32Array((n + 1) ** 2); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) g[j * (n + 1) + i] = at(i / n * T, j / n * T); return g; }, road: (x, z) => at(clamp(x - t.ox, 0, T), clamp(z - t.oz, 0, T)), level: q => this.wilds.waterY(q) });
    return { land, inside: (x, z) => { const u = x / T, v = z / T, la = a.lat + (b.lat - a.lat) * u + (c.lat - a.lat) * v, lo = a.lon + (b.lon - a.lon) * u + (c.lon - a.lon) * v; return la > s && la < n && lo > w && lo < e; } };
  }
  /* a country tile is shaped from the relief, so that has to be here first */
  reliefFor(t) { const q = this.frame.toLatLon((t.tx + .5) * this.T, (t.tz + .5) * this.T); return this.provider.relief.load(q.lat, q.lon, 1.5).then(() => new Promise(r => setTimeout(r))); }
  /* Getting a new square ready, a step a frame (runJobs). Until the last step the coarse land stands there; nothing is registered before that but the surface, so a square you turned away from can simply be dropped. */
  *initTile(t, data) {
    data=mappedPortAreas(data,this.regionKey);
    const icon = b => this.landmarks.has(b.id), hf = new HeightField(data), at = (x, z) => hf.at(x, z); if (!data.country) this.provider.airfields?.grade(hf.h, hf.n - 1, t.ox, t.oz, this.T, this.frame); yield;
    if (!data.country && this.region.bbox && !this.profile) { const J = this.edgeOf(t, at); if (J) data = joinEdge(data, J.land, J.inside); yield; }
    if (data.country && data.town && !this.profile) data = yield* fillSteps(data, at, { style: this.land.style, hard: this.venues.hard(t.ox, t.oz, this.T), most: 900 });
    if (hf.baked) meetDecks(hf, data); else carveRoads(hf, data); yield; earthworks(hf, data); hf.metro = data.country||this.regionKey==='johannesburg'||this.regionKey==='durban'; yield;
    if (!data.country) { data = clearRoads(data, at, b => icon(b) || b.am === 'fuel' || b.id === 172893308 || b.id === 1125233758); yield; if (!this.profile && this.regionKey !== 'robben') data = yield* fillSteps(data, at, { style: this.land.style, hard: this.venues.hard(t.ox, t.oz, this.T), calm: this.regionKey === 'capetown' ? [-1200 - t.ox, 4500 - t.oz, 1350] : null });   /* the old centre of Cape Town is mapped to the last wall: its gaps are real squares */ yield; }
    { const s = assembleStations(data, at, icon); t.stations = s.sites; data = s.data; }
    if(!hf.metro) hf.enableDetail(t.ox, t.oz, this.summit.detail); else if (data.heights?.fine && this.wilds.crag(hf, data.heights, t.ox, t.oz)) hf.metro = false; yield;
    // the cities' own files have no railway: it comes from the country data, so a train there runs on rails too
    if (!data.country && this.land.on && !this.profile) { const rails = this.land.railsIn(t.tx, t.tz, (x, z) => x >= t.ox && z >= t.oz && x <= t.ox + this.T && z <= t.oz + this.T ? at(x - t.ox, z - t.oz) : this.heightAt(x, z)); if (rails.length) { data = { ...data, rails }; const near = rails.map(r => { const p = []; for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i] / 10, r.p[i + 1] / 10]); return { p, w: 2.6 }; }); data.hard = { bands: [...(data.hard?.bands || []), ...near], polys: data.hard?.polys || [] }; } yield; }
    // Railways for detailed cities are attached above, after infill. Reject only generated plots now, before mesh/collision/mask registration.
    data = normalizeMassing(clearGeneratedPlots(data)); if(data.ends?.length)data={...data,ends:roadEndCaps(data,at),roadEndsChecked:true}; yield;
    if (data.quay) data = { ...data, hard: { bands: data.hard?.bands || [], polys: [...(data.hard?.polys || []), data.quay.map(v => v / 10)] } };
    t.mask = landMask(data); yield; t.land=landRaster(data,this.T);yield;
    this.surface.T = this.T; yield* this.surface.addSteps(t.key, { ...data, hard: join(this.venues.hard(t.ox, t.oz, this.T), data.hard) }, t.ox, t.oz,(x,z)=>at(x,z)>.35); yield;
    const parkSpec=this.surfaceOn&&!this.profile?parkSite(this.regionKey,t.key,data,at,(x,z)=>this.surface.classAt(t.ox+x,t.oz+z)):null;if(parkSpec){this.surface.pave(t.key,parkSpec.x,parkSpec.z,0,...PARK_HALF,SURF.APRON);data={...data,pois:[...(data.pois||[]),{x:parkSpec.x*10,z:parkSpec.z*10,k:'leisure:skatepark',n:parkSpec.name,fictional:true}]};}
    if (!data.groceries) { const own = tagged(data); data = { ...data, groceries: true, ...(own.length ? { pois: [...(data.pois || []), ...own] } : {}) }; }
    for (const p of data.pois || []) if (p.sourceName===undefined) Object.assign(p, mappedBusinessFields(p.k, p.n || '')); t.data = data; t.hf = hf; t.prep = null; this.heightGen++; t.state = 'building'; t.latency = performance.now() - t.t0; this.stats.loaded++;
    t.group = new THREE.Group(); t.group.position.set(t.ox - this.origin.x, 0, t.oz - this.origin.z); this.group.add(t.group);
    this.graph.addTile(t.key, data, t.ox, t.oz);
    if(parkSpec){t.skatePark=buildSocialPark(parkSpec,at,t.ox,t.oz);for(const m of t.skatePark.meshes){m.userData.kind='skate-park';t.group.add(m);t.meshes.push(m);}t.iconMats=(t.iconMats||[]).concat(t.skatePark.mats);}
    if(this.rectDist(t,this.walker.x,this.walker.z)<135)this.rig.fc=null;
    // The central station is a canopy over the tracks. Do not extrude it
    // as a solid city block or give the platform a solid wall.
    if(this.regionKey==='capetown'&&t.key==='-1_4'&&this.provider.cape){
      t.data=data={...data,buildings:data.buildings.filter(b=>b.id!==424212273)};
    }
    for(const b of data.buildings)if(TRUE_HEIGHT[b.id])b.h=TRUE_HEIGHT[b.id];
    const icons=data.buildings.filter(b=>this.landmarks.has(b.id));
    for(const b of icons)landmark(t,b);
    // The stadium's arch spans the field. Its polygon must not block the street.
    this.bi.addTile(t.key, solids(this.regionKey, icons.length ? {...data,buildings:data.buildings.filter(b=>b.id!==172893308)} : data, t.ox, t.oz, this.T), t.ox, t.oz); for (const q of this.bi.byTile.get(t.key) || []) q.ghost = true;
    for(const u of this.tiles.values())if(u!==t&&(u.flora||u.props)&&Math.abs(u.tx-t.tx)<=1&&Math.abs(u.tz-t.tz)<=1)this.flora.pruneCrowns(this,u,t);   /* nothing stops you before you can see it */
    t.mTerrain = tileMaterial({ side: THREE.DoubleSide, rough: 1, pit: this.pitU, org: this.grainU }); t.mRoad = tileMaterial({ polygonOffset: 4, pit: this.pitU }); t.mBld = tileMaterial({ windows: true, side: THREE.DoubleSide, rough: 0.85, hole: this.homes.hole }); t.mats = [t.mTerrain, t.mRoad, t.mBld]; for (const m of t.mats) m.userData.u.uNight.value = this.dark;
    for (const m of t.mats) m.userData.u.uFade.value = this.rectDist(t, this.walker.x, this.walker.z) < 420 ? 1 : 0;   /* terrain and roads may fade; occupied building shells remain opaque */
    t.mBld.userData.u.uFade.value = 1;
    t.jobs = this.tileJobs(t);
  }
  *tileJobs(t) {
    const d = t.data, T = this.T, H = (x, z) => t.hf.at(clamp(x, 0, T), clamp(z, 0, T));
    { const G = this.surfaceOn && this.surface.groundPixels(t.key); if (G) { const x = t.groundTex = new THREE.DataTexture(G.data, G.n, G.n); x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.needsUpdate = true; t.mTerrain.userData.u.uGround.value = t.mRoad.userData.u.uGround.value = x; } }
    yield;
    const roads = yield* layRoads(this.summit.active ? { ...d, roads: d.roads.filter(r => !this.summit.ownsWay(r.id)) } : d, H, this.graph.closed,t.decks=new Decks(),this.surfaceOn?(x,z)=>this.surface.pavedRound(t.key,x,z):null);   // the hiking trail draws its own tread
    t.floors=null;t.roadMeshes=[];t.curbSource=t.curbIndex=null; if (t.stations?.length) roads.apron = aprons(t.stations, H);
    for (const [name, a] of Object.entries(roads)) { const g = toGeometry(a); if (!g) continue; const m = new THREE.Mesh(g, t.mRoad); t.roadMeshes.push(m); m.receiveShadow = true; m.userData.kind = 'road-' + name; t.group.add(m); t.meshes.push(m); }
    this.stats.built++; yield;
    for (const m of [waters(d, H, (x, z) => this.wilds.riverY(x + t.ox, z + t.oz) - .45), ...rails(d, H), bridges(d, H, t.decks)]) if (m) { t.group.add(m); t.meshes.push(m); }
    yield* this.buildGantries(t,H); yield;
    if (d.quay || d.roads.some(r => r.mole)) { for (const m of yield* quays(t, t.decks, (x, z) => !this.bi.inside(x + t.ox, z + t.oz))) { t.group.add(m); t.meshes.push(m); } yield; }
    // The actual road, rail and quay decks are installed. Finish the street
    // illumination before expensive frontage and park-tree work. Keep the
    // pre-existing sign readiness and exact clearance rules intact.
    t.glow=(t.stations || []).flatMap(s => Array(5).fill([[-.5, 0], [0, 0], [.5, 0]].map(([a, b]) => spot(s, a * s.hx, b * s.hz)))).flat();
    t.street=yield* this.streetSteps(t,lamps=>this.lightTileSteps(t,lamps)); yield;
    t.lots=frontages(d,this.regionKey==="capetown");
    const shops=t.shops=this.shops(d,t.hf,t), all=d.buildings, chunk = 9; t.bld = []; t.bldDetails=[]; yield; d.stepsBack ||= stepsBack(all); yield;
    t.frontages=this.surfaceOn&&this.placesOn!==false?planFrontages({...d,region:this.regionKey},H,(x,z)=>[SURF.ROAD,SURF.PAVEMENT,SURF.PLAZA,SURF.APRON,SURF.PATH].includes(this.surface.classAt(x+t.ox,z+t.oz)),(x,z)=>!this.bi.inside(x+t.ox,z+t.oz),(id,p)=>shops.has(id)||this.landmarks.has(id)||!!d.stepsBack?.get(p)||d.stepsBack?.hidden?.has(p)):[];yield;
    for (let i = 0; i < all.length; i += chunk) {
      const part = { land:d.land ||= working(d.areas),fronts:t.lots.fronts,ways:t.lots.ways,region:this.regionKey, tx:d.tx, tz:d.tz, size:d.size, stepsBack: d.stepsBack, buildings: all.slice(i, i + chunk) }, r = buildGeometry(part, H, b => !shops.has(b.id) && !this.landmarks.has(b.id), { architecture:{maxTriangles:4200}, foundationUnder:(xs,zs)=>t.hf.foundationUnder(xs,zs), pave: this.surfaceOn ? (x, z) => this.surface.classAt(x + t.ox, z + t.oz) !== SURF.ROAD && ![SURF.BUILDING, SURF.WATER, SURF.GREEN].includes(this.surface.classAt(x + t.ox, z + t.oz)) : null, street: this.surfaceOn ? (x, z) => [SURF.ROAD, SURF.PAVEMENT, SURF.PLAZA, SURF.APRON, SURF.PATH].includes(this.surface.classAt(x + t.ox, z + t.oz)) : null });
      if (r) { t.glow.push(...r.shops); const m = new THREE.Mesh(r.geometry, t.mBld); m.castShadow = true; m.receiveShadow = true; m.userData.kind = 'bld'; m.visible = detailedBuildingsVisible(t, this.horizon?.blocks); t.group.add(m); t.meshes.push(m); t.bld.push(m); if(r.detailGeometry){const q=new THREE.Mesh(r.detailGeometry,t.mBld);q.name="Near architecture fittings";q.userData.kind="bld-detail";q.receiveShadow=true;q.castShadow=!!this.a.graphicsFine?.()&&!!this.a.fine;q.visible=t.lod==='near'&&detailedBuildingsVisible(t,this.horizon?.blocks);t.group.add(q);t.meshes.push(q);t.bldDetails.push(q);} }
      yield;
    }
    mergeParts(t); this.drawShops(t);if(t.frontages?.length){t.frontage=makeFrontage(t.frontages,this.homes?.hole);if(t.frontage){t.frontage.visible=false;t.group.add(t.frontage);}} for (const q of this.bi.byTile.get(t.key) || []) q.ghost = false;   // one mesh for the shops of a tile, not one each: seventy of them down a street were seventy draws
    yield;
    // Early road lamps already own the published texture. Once mapped tenant
    // facades are known, prepare their combined map off-screen and swap once.
    if(t.frontages?.length&&!t.facadeLightsReady){const previous=t.lampTex,combined=yield* lampMapSteps(t.street.lamps,this.T,t.glow,frontageLights(t.frontages));t.lampTex=combined;t.facadeLightsReady=true;for(const m of t.mats)m.userData.u.uLamp.value=combined;previous?.dispose();}
    if(t.lampTex)yield* shopLampMapSteps(t.lampTex,t.glow,this.T);
    // Every opaque shell and its shop lightmap are complete. Swap the
    // skyline owner now; do not wait on unrelated population jobs.
    this.publishShell(t);
    yield;
    let birthGate,birthTick;const carCan=p=>{if(!this.driving)return true;if(birthTick!==this.sim.time){birthTick=this.sim.time;birthGate=carBirthGate(this,this.focus(),false);}return birthGate(p);};
    if (t.data?.pois) this.sim.draw(t.key, t.data.pois.filter(p => /^(shop|tourism|amenity:(cafe|restaurant|bar|pub|fast_food|taxi|bus_station|marketplace|bank|theatre|cinema|nightclub|post_office)|railway:station)/.test(p.k)).map(p => [t.ox + p.x / 10, t.oz + p.z / 10])); yield* this.sim.filling(t.key, this.profile ? this.profile.population.density : this.sim.scheduled?9:this.regionKey?8:3.8, this.profile ? null : this.walker, this.profile||!this.driving?null:carCan); yield;
    if(!this.store)this.store=this.nearestStore(this.walker.x,this.walker.z);
    t.state = 'ready'; t.jobs = null; this.applyLod(t, this.nearing(t), true);
    for (const q of this.bi.byTile.get(t.key) || []) q.ghost = false;
    /* what is behind you, and what no shadow map reaches, is left out square by square. The ground itself changes its mesh with distance and stays whole */
    if (this.pieces !== false) { const staticParts=new Set(t.meshes); (t.later ||= []).push(cutAll(t.group, { skip: m => !staticParts.has(m) || m === t.terrain || m === t.sky || m === t.shopMesh, live: () => this.tiles.get(t.key) === t })); }
  }
  syncFrontage(t){t.frontage?.userData?.setCovered?.(t.props?.visible!==false&&t.places?t.places.userData.signIds:null);}
  publishShell(t){
    t.shellReady=true;
    for(const m of t.bld||[])m.visible=detailedBuildingsVisible(t,this.horizon?.blocks);if(t.frontage)t.frontage.visible=detailedBuildingsVisible(t,this.horizon?.blocks);this.syncFrontage(t);
    for(const m of t.bldDetails||[])m.visible=t.lod==='near'&&detailedBuildingsVisible(t,this.horizon?.blocks);
    this.horizon?.blocks?.update(this);
  }
  /* the shops of a tile without the one that is open: that one is really there, to walk into. Building them again takes a few milliseconds, on the way through a door. */
  drawShops(t, open = this.storeActive ? this.store.id : null) {
    const d = t.data, shut = d.buildings.filter(b => t.shops.has(b.id) && b.id !== open), r = shut.length ? buildGeometry({ land: d.land, region: this.regionKey, tx: d.tx, tz: d.tz, size: d.size, stepsBack: d.stepsBack, buildings: shut }, (x, z) => t.hf.at(clamp(x, 0, this.T), clamp(z, 0, this.T)), null, {foundationUnder:(xs,zs)=>t.hf.foundationUnder(xs,zs)}) : null; let m = t.shopMesh;
    if (!r) { if (m) { m.removeFromParent(); m.geometry.dispose(); t.bld.splice(t.bld.indexOf(m), 1); t.meshes.splice(t.meshes.indexOf(m), 1); t.shopMesh = null; } return; }
    if (m) { m.geometry.dispose(); m.geometry = r.geometry; return; }
    m = t.shopMesh = new THREE.Mesh(r.geometry, t.mBld); m.castShadow = m.receiveShadow = true; m.userData.kind = 'bld'; m.visible = detailedBuildingsVisible(t, this.horizon?.blocks); t.group.add(m); t.meshes.push(m); t.bld.push(m);
  }
  runJobs(ms = BUDGET.jobMs) {
    const t0 = performance.now(), left = () => performance.now() - t0 < ms;
    const f=this.focus();
    const pending = [...this.tiles.values()].filter(t => t.prep || t.jobs || t.later).map(t => {
      const d=this.nearing(t),here=f?this.rectDist(t,f.x,f.z):d,late=t.later&&!t.jobs&&!t.prep;
      const phase=late?t.later[0]?.streamRole||'later':roadTileReady(t)?(t.lampsReady?'shell':'lamp'):'road';
      return [streamPriority(d,here,phase,this.leadV||0),t,late||roadTileReady(t)?1:0,here];
    }).sort((a,b)=>a[0]-b[0] || a[2]-b[2] || a[3]-b[3]); // Protect nearby road deadlines and let actual streets finish dressing before distant optional work.
    const go = (t, kind, g) => { const at = performance.now(), d = g.next().done, took = performance.now() - at; t.steps = (t.steps || 0) + 1; if (took > 8) { const L = this.longSteps ||= []; L.push([kind, t.steps, t.key, Math.round(took)]); if (L.length > 40) L.shift(); } return d; };
    for (const [, t] of pending) {
      const core=!!(t.prep||t.jobs);
      while (t.prep && left()) try { if (go(t, 'prep', t.prep)) break; } catch (e) { this.tiles.delete(t.key); this.surface.removeTile(t.key); this.say('Tile ' + t.key + ' failed: ' + e.message, 4000); break; }
      while (t.jobs && left()) if (go(t, 'build', t.jobs)) break;
      // Yield to the other ranked tiles once this generator completes:
      // a newly exposed optional cut/art job must not inherit its priority.
      while (!core && t.later && !t.jobs && left()) if (go(t, 'dress', t.later[0])) { t.later.shift(); if (!t.later.length) t.later = null; break; }
      if (!left()) break;
    }
  }
  /* LOD 0 far skyline, 1 district, 2 street (facades + props); hysteresis so tiles do not flicker at the thresholds */
  applyLod(t, dr, force) {
    const cur = t.lod; let next = cur;
    if (!cur || force) next = dr < BUDGET.nearIn ? 'near' : dr < BUDGET.midIn ? 'mid' : 'far';
    else if (cur === 'near') { if (dr > BUDGET.nearOut) next = dr < BUDGET.midIn ? 'mid' : 'far'; }
    else if (cur === 'mid') { if (dr < BUDGET.nearIn) next = 'near'; else if (dr > BUDGET.midOut) next = 'far'; }
    else if (dr < BUDGET.midIn) next = dr < BUDGET.nearIn ? 'near' : 'mid';
    if(t.lampPosts)t.lampPosts.visible=next!=='far'&&lampPostVisible(t.lampPosts.visible,dr);
    if(t.gantries)t.gantries.visible=next!=='far';
    // Street dressing has its own warm-up band, not the facade detail
    // band. Preparing a group earlier does not turn distant facades on.
    const warm=()=>{const want=streetWarm(!!t.props,next,dr,this.leadV||0);
      if(want&&!t.props&&t.street&&t.state==='ready')this.addProps(t);
      else if(!want&&t.props)this.dropProps(t);
      if(t.props){const f=this.focus();t.props.visible=next==='near'||!!f&&this.rectDist(t,f.x,f.z)<540;}this.syncFrontage(t);};
    if (next === cur && !force) {warm();return;}
    t.lod = next; this.stats.lodSwaps++;
    const stride = lodStride(t.data.grid, next === 'near' ? 1 : next === 'mid' ? 3 : 8);
    if (!t.terr[stride]) { t.terr[stride] = terrainGeometry(t.hf, t.mask, stride, this.surfaceOn ? (x, z, q) => this.surface.pavedNear(t.key, x, z, q) : null, stride === 1 && t.hf.detailed && this.summit.tier !== 'low' ? 2 : 1); if (stride === 1 && t.roadMeshes?.length) {t.grassGroundPending=true;const prep=function*(){yield* pressing(t.terr[1],t.hf,t.roadMeshes.filter(m=>/^road-(major|minor)/.test(m.userData.kind)).map(m=>({p:m.geometry.attributes.position.array,i:m.geometry.index.array})));t.grassGroundPending=false;};const g=prep();g.streamRole='road';(t.later ||= []).unshift(g);} }
    if (!t.terrain) { t.terrain = new THREE.Mesh(t.terr[stride], t.mTerrain); t.terrain.receiveShadow = true; t.group.add(t.terrain); t.meshes.push(t.terrain); } else t.terrain.geometry = t.terr[stride];
    t.mBld.userData.u.uDetail.value = next === 'near' ? 1 : 0;
    for (const m of t.meshes) if (m.userData.kind === 'road-minor') m.visible = next !== 'far';
    // far tiles show only the skyline: tall or large buildings (built once, on demand)
    if (next === 'far' && !t.sky && t.data && !this.horizon?.blocks) { const T = this.T, H = (x, z) => t.hf.at(clamp(x, 0, T), clamp(z, 0, T)), id = this.store && this.store.id;
      const r = buildGeometry(t.data, H, b => b.id !== id && !this.landmarks.has(b.id) && (b.h >= 16 || b.p.length > 16), { mid: true, foundationUnder:(xs,zs)=>t.hf.foundationUnder(xs,zs,[8]) }); if (r) { t.sky = new THREE.Mesh(r.geometry, t.mBld); t.sky.receiveShadow = true; t.group.add(t.sky); t.meshes.push(t.sky); } else t.sky = null; t.skyTried = true; }
    for (const m of t.bld || []) m.visible = detailedBuildingsVisible(t, this.horizon?.blocks);if(t.frontage)t.frontage.visible=detailedBuildingsVisible(t,this.horizon?.blocks);
    for (const m of t.bldDetails || []) {m.visible=next==='near'&&detailedBuildingsVisible(t,this.horizon?.blocks);m.castShadow=!!this.a.graphicsFine?.()&&!!this.a.fine;}
    if (t.sky) t.sky.visible = next === 'far';
    // Finish/hide the old representation in the same tick, rather than waiting
    // for the next quarter-second streaming pass with both shells on screen.
    this.horizon?.blocks?.update(this);
    if(t.lampPosts)for(const m of t.lampPosts.children)m.castShadow=next==='near';
    warm();
    if (next === 'far') this.art.drop(t); else if (t.street && t.state==='ready' && this.surfaceOn && this.clutterOn !== false && !this.art.sets.has(t.key)) { const T = this.T, H = (x, z) => t.hf.at(clamp(x, 0, T), clamp(z, 0, T)); (t.later ||= []).push(this.art.hang(t, H, (x, z) => this.pavement(clamp(x, 0, T) + t.ox, clamp(z, 0, T) + t.oz, H(x, z)))); }
    // ground clutter (flora.js): full density near, trees and rocks only in the mid ring, nothing far away
    const fd = next === 'near' ? 1 : next === 'mid' ? 0.5 : 0;
    if (fd !== (t.floraD || 0)) { if (!fd) { this.flora.drop(t.flora); t.flora = null; } t.floraD = fd;   // the old plants stand until the new ones are ready
      if (fd && t.data && this.floraOn !== false) { const plant = function* () { const live = () => t.floraD === fd && this.tiles.get(t.key) === t; if (!live()) return; const T = this.T, H = (x, z) => t.hf.at(clamp(x, 0, T), clamp(z, 0, T)); const G = this.flora.grow(t, H, this.surfaceOn ? (() => { const open = this.venues.open(t.ox, t.oz, T); const road = (x,z,r)=>{ const X=t.ox+x,Z=t.oz+z; if(!this.graph.clearOfRoads(X,Z,r+.4))return true;for(const [a,b] of [[X-r,Z],[X+r,Z],[X,Z-r],[X,Z+r]]){const k=Math.floor(a/T)+'_'+Math.floor(b/T);if(k!==t.key&&!this.graph.byTile.has(k))return true;}return false;};const crown=(sp,x,y,z,sx,sy,sz,yaw)=>this.flora.clearCrown(this,sp,t.ox+x,y,t.oz+z,sx,sy,sz,yaw);return Object.assign((x,z,r,stone)=>!(open&&open(t.ox+x,t.oz+z))&&this.surface.vegetationOk(t.ox+x,t.oz+z,r)&&!(stone&&road(x,z,r)),{road,crown}); })() : null, fd); let r; while (!(r = G.next()).done) { yield; if (!live()) return; } this.flora.drop(t.flora); t.flora = r.value; if (t.flora) { t.group.add(t.flora); this.stage?.weed(t); } }.bind(this); t.plant = plant; const job=plant();job.streamRole='flora';const q=t.later ||= [];q.splice(q[0]?.streamRole==='dress'?1:0,0,job); } }
  }
  streetOf(t) {const g=this.streetSteps(t);let r;while(!(r=g.next()).done){}return r.value;}
  *streetSteps(t,publishLamps=null) { const T = this.T, H = (x, z) => t.hf.at(clamp(x, 0, T), clamp(z, 0, T)); return yield* streetPropSteps(t.data, H, streetPropRoad, this.surfaceOn ? (x, z, rad) => this.surface.vegetationOk(t.ox + x, t.oz + z, rad) : null, this.surfaceOn ? (x, z) => { const c = this.surface.classAt(t.ox + x, t.oz + z); return c !== SURF.BUILDING && c !== SURF.WATER; } : null, t.decks ? (x, z, y, h) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) for (let d = 2.5; d <= h; d += 2) if (t.decks.at(x + a, z + b, y, y + d) > y + 1.6) return true; return false; } : null,publishLamps); }
  /* Highway identification is part of the road, not the late street dress.
     Keep the exact original sign meshes through near/mid handoffs. */
  *buildGantries(t,H) {
    if(t.gantries)return;
    const g=t.gantries=new THREE.Group();g.name='Mapped highway gantries';g.visible=t.lod!=='far';t.group.add(g);
    // overhead gantries on one-way motorways: two legs, a beam and a green panel facing oncoming traffic
    let built=0;for (const [x, y, z, yaw, hw, label, arm] of (yield* gantrySteps(t.data,H))) {
      const gr = new THREE.Group(), span = hw + 1.3, mid = arm ? arm * span * .46 : 0, steel = this.gantryMat ||= new THREE.MeshStandardMaterial({ color: 0x8c8f93, roughness: 0.55, metalness: 0.5 });
      const wide = arm ? .52 : .34, leg = new THREE.BoxGeometry(wide, 6.6, wide); for (const sd of arm ? [arm] : [-1, 1]) { const m = new THREE.Mesh(leg, steel); m.position.set(sd * span, 3.3, 0); gr.add(m); }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(arm ? span * 1.08 : span * 2 + 0.4, 0.5, 0.45), steel); beam.position.set(mid, 6.5, 0); gr.add(beam);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(7, hw * 1.5), 1.9), this.wilds.signMat(label)); panel.position.set(mid, 7.45, -0.3); panel.rotation.y = Math.PI; gr.add(panel);
      const back = new THREE.Mesh(new THREE.BoxGeometry(Math.min(7, hw * 1.5), 1.9, 0.08), steel); back.position.set(mid, 7.45, -0.22); gr.add(back);
      gr.position.set(x, y, z); gr.rotation.y = yaw; gr.traverse(o => { o.castShadow = true; }); g.add(gr);if(++built%4===0)yield;
    }
  }
  /* the first part stands at once, the rest follows a step a frame */
  addProps(t) { const g=new THREE.Group();t.props=g;t.group.add(g);const job=this.propSteps(t,g);job.streamRole='dress';(t.later ||= []).unshift(job); }
  *propSteps(t,g) {
    if(t.props!==g)return;
    if (t.data.country && !t.vines) { t.vines = vines(t.data, (x, z) => t.hf.at(x, z)) || true; if (t.vines.isObject3D) { t.group.add(t.vines); t.meshes.push(t.vines); } }
    const T = this.T, H = (x, z) => t.hf.at(clamp(x, 0, T), clamp(z, 0, T)), p = t.street ||= this.streetOf(t);
    t.lampPoints=p.lamps; t.propTrees = p.trees; this.lightTile(t, p.lamps);
    const F = (x, z) => this.pavement(clamp(x, 0, T) + t.ox, clamp(z, 0, T) + t.oz, H(x, z)); if(t.lots)yards(t,(x, z) => t.hf.seen(clamp(x, 0, T), clamp(z, 0, T)),this.bi);
    yield; if (t.props !== g) return;
    if (p.trees.length) { const street = PLANTING[this.look?.trees || 'cape'].street, by = {}, M = new THREE.Matrix4(), s = new THREE.Vector3(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), white = new THREE.Color(); const accepted=[];p.trees.forEach((v,i)=>{const sp=street[i%street.length],[x,y,z,k]=v,f=.62*k;if(this.flora.clearCrown(this,sp,t.ox+x,y,t.oz+z,f,f,f,x*7.3+z)){(by[sp]||=[]).push(v);accepted.push(v);}});t.propTrees=accepted;
      for (const [sp, list] of Object.entries(by)) { const m = new THREE.InstancedMesh(this.flora.S[sp].geo, this.flora.mat, list.length); m.userData.shared = true; m.userData.trees = list; list.forEach(([x, y, z, k], i) => { const f = 0.62 * k; m.setMatrixAt(i, M.compose(pp.set(x, y, z), q.setFromAxisAngle(up, x * 7.3 + z), s.set(f, f, f))); const v = 0.86 + (i * 0.37 % 1) * 0.28; m.setColorAt(i, white.setRGB(v, v, v)); }); m.castShadow = true; this.flora.light(m, sp); g.add(m); } }
    t.propCount = p.lamps.length + (t.propTrees?.length||0);
    yield; if (t.props !== g) return;
    // real places: named storefronts and fuel forecourts from the tile's OSM POIs (places.js)
    if (this.placesOn !== false) { const ox = t.ox, oz = t.oz, roadNear = (x, z) => { const r = this.graph.nearest(x + ox, z + oz, 70, true); return r ? { x: r.x - ox, z: r.z - oz, yaw: Math.atan2(r.edge.b.x - r.edge.a.x, r.edge.b.z - r.edge.a.z) } : null; };
      const G = this.places.open(t, F, roadNear, (x, z) => !this.bi.inside(x + ox, z + oz),
        (x,z)=>this.surface.classAt(x+ox,z+oz)===SURF.PAVEMENT && this.graph.clearOfRoads(x+ox,z+oz,.28),this.a.env.p.time,this.activeShopVisit()); let r; while (!(r = G.next()).done) { yield; if (t.props !== g) return; } t.places = r.value; if (t.places) g.add(t.places);this.syncFrontage(t); }
    yield; if (t.props !== g) return;
    (this.steeples ||= new Steeples(this)).build(t, H); yield; if (t.props !== g) return;
    if (this.surfaceOn && this.clutterOn !== false) { yield* (this.stage ||= new Stage(this, new URL('data/world/za/', document.baseURI).href)).plan(t, F); if (t.props !== g) return; for (const _ of (this.clutter ||= new Clutter(this)).lay(t, F)) { yield; if (t.props !== g) return; } yield; if (t.props !== g) return; this.graffiti.build(t, H); this.papers.build(t, F); } t.lived = g; yield; if (t.props !== g) return; if (this.surfaceOn && t.data.country && !t.data.town) (this.fences ||= new Fences(this)).build(t, H);
  }
  /* walls, roads and ground all read the same darkness, so lamps light every one of them */
  get dark() { return Math.max(1 - this.a.env.day, .78 * (this.a.env.gloom || 0)); }
  nightfall(options) { const n = this.dark; NIGHT_OCCUPANCY.value=(this.windowNight ||= new WindowNightClock(0,this.a.env.p.time)).observe(this.a.env.p.time,options); GROUND.uNight.value = n; FRONTAGE_CLOCK.value=this.a.env.p.time;for (const t of this.tiles.values()) for (const m of t.mats || []) m.userData.u.uNight.value = n; this.updateShopShutters(); }
  updateShopShutters(){const h=this.a.env.p.time,v=this.activeShopVisit();for(const t of this.tiles.values())t.places?.userData.shutters?.update(h,v);}
  /* every street lamp of a tile: the light map its materials read, and a glowing bulb you can see from across the city */
  lightTile(t, lamps) {const g=this.lightTileSteps(t,lamps);let r;while(!(r=g.next()).done){}return r.value;}
  *lightTileSteps(t, lamps) {
    if (t.lampsReady) return; if(!lamps.length&&!t.frontages?.length){t.lampPoints=lamps;t.lampsReady=true;return;} t.lampTex = yield* lampMapSteps(lamps,this.T,t.glow,frontageLights(t.frontages||[]));t.facadeLightsReady=!!t.frontages?.length;for(const m of t.mats)m.userData.u.uLamp.value=t.lampTex; if(!lamps.length){t.lampPoints=lamps;t.lampsReady=true;return;}
    this.bulbMat ||= bulbMaterial();const n=clamp((this.dark-.5)*3,0,1);this.bulbMat.uniforms.uNight.value=n;this.bulbMat.uniforms.uPx.value=(this.a.renderer?.domElement.height||900)*1.3;
    t.bulbs=bulbCloud(lamps,this.bulbMat);t.bulbs.visible=n>.02;t.group.add(t.bulbs);t.beams=(this.beams ||= new Beams(this)).lamps(t,lamps);
    const g=t.lampPosts=new THREE.Group();g.name='Streamed streetlamp standards';g.visible=t.lod!=='far'&&lampPostVisible(false,this.nearing(t));t.group.add(g);
    for(const [k,L] of LAMPS.entries()){const list=lamps.filter(l=>l[4]===k);if(!list.length)continue;const m=new THREE.InstancedMesh(lampGeometry(k),lampMaterial,list.length),M=new THREE.Matrix4();m.userData.shared=true;list.forEach(([x,y,z,yaw],i)=>m.setMatrixAt(i,M.makeRotationY(yaw).setPosition(x,y,z)));m.castShadow=t.lod==='near';m.userData.lamp=L.head;g.add(m);}
    t.lampPoints=lamps;t.lampsReady=true;this.lampRevision=(this.lampRevision||0)+1;

  }
  dropProps(t) { if (!t.props) return; this.stage?.drop(t); this.clutter?.drop(t); this.graffiti?.drop(t); this.papers?.drop(t); this.fences?.drop(t); if (t.places) { this.places.drop(t.places); t.places = null; } this.syncFrontage(t);t.lived = null; t.porch=null;t.stoeps=null;t.group.remove(t.props); t.props.traverse(o => { if (o.isInstancedMesh) { o.dispose(); if (!o.userData.shared) o.geometry.dispose(); } }); t.props = null; }
  unloadTile(k) {
    const t = this.tiles.get(k); if (!t) return; this.tiles.delete(k); if (t.hf) this.heightGen++;
    if (t.abort && t.state === 'loading') { t.abort.abort(); this.surface.removeTile(k); return; }
    // Reclaim only dormant procedural actors. Edited actors and live travellers survive.
    for(const [id,a] of this.sim.actors)if(a.tile===k && a.tier==='far' && !id.startsWith('edit#'))this.sim.actors.delete(id);
    this.graph.removeTile(k); this.surface.removeTile(k); this.bi.removeTile(k); this.dropProps(t); this.art.drop(t); this.flora.drop(t.flora); t.flora = null;
    if(t.frontage)disposeFrontage(t.frontage);t.lampTex?.dispose(); t.groundTex?.dispose(); t.bulbs?.geometry.dispose(); t.beams?.geometry.dispose();
    if(t.lampPosts){for(const m of t.lampPosts.children)m.dispose();t.lampPosts.removeFromParent();}
    if(t.gantries){const geometries=new Set();t.gantries.traverse(m=>{if(m.isMesh)geometries.add(m.geometry);});for(const g of geometries)g.dispose();t.gantries.removeFromParent();}
    if (t.group) { this.group.remove(t.group); for (const m of t.meshes) m.geometry && m.geometry.dispose(); Object.values(t.terr).forEach(g => g.dispose()); t.mats.forEach(m => m.dispose()); t.iconMats?.forEach(m=>m.dispose()); }
    this.stats.unloaded++;
  }

  /* true while the ground around you is still being fetched and built, and for a moment after */
  get settling() { const now = performance.now(); if (!this.ready) return (this.settleAt = now, true); for (const t of this.tiles.values()) if (t.state !== 'ready' && t.state !== 'error' || t.later) { this.settleAt = now; break; } return now - (this.settleAt || 0) < 900; }
  /* the chase camera never ends up inside a building: walk the boom from the player outwards and stop short of the first wall (the height test lets it go over low roofs) */
  /* you are down: the camera comes round to where nothing is in the way and looks at you from above. After that it is yours to turn. */
  /* how far the camera has backed off to show a fight indoors: 0 through your own eyes, 1 over the shoulder. Fists cannot be seen from inside your own head */
  scuffle(dt) { const b = this.brawl, on = b.act || b.stance > 0 || b.reel > 0 || b.guard || this.knocked || this.ko.down; if (dt) this.over = (this.over || 0) + ((on ? 1 : 0) - (this.over || 0)) * (1 - Math.exp(-(on ? 11 : 3) * dt)); return this.over || 0; }
  watchBody(dt) {
    const c = this.a.cam, w = this.walker, F = this.fallen ||= { t: 0, yaw: null }; F.t += dt; if (F.yaw === null) { const free = a => { let d = 0; while (d < 5.5 && !this.bi.inside(w.x + Math.sin(a) * (d + .5), w.z + Math.cos(a) * (d + .5))) d += .5; return d; }; let best = -1; for (let i = 0; i < 16; i++) { const a = c.yaw + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, q = Math.min(5, free(a)) - i * .06; if (q > best) { best = q; F.yaw = a; } } }
    const k = 1 - Math.exp(-3.2 * dt); if (F.t < 1.6) { c.yaw += Math.atan2(Math.sin(F.yaw - c.yaw), Math.cos(F.yaw - c.yaw)) * k; c.pitch += (.52 - c.pitch) * k; } if (c.dist < 4.4) c.dist += (4.4 - c.dist) * k;
  }
  boom(target, pos) {
    const ox = this.origin.x, oz = this.origin.z, N = 14, near = [...(this.clutter?.boxes(target.x + ox, target.z + oz, 9) || []), ...(this.stage?.boxes(target.x + ox, target.z + oz, 9) || []).filter(b => FIRM.test(b.of[0]) || b.wall)].filter(b => b.h[0] > .3 || b.of);
    for (const b of near) { const yaw = 2 * Math.atan2(b.q[1], b.q[3]), c = Math.cos(yaw), s = Math.sin(yaw), lo = (x, z) => { const dx = x + ox - b.c[0], dz = z + oz - b.c[2]; return [dx * c - dz * s, dx * s + dz * c]; }; for (let k = 2; k <= N; k++) { const f = k / N, x = target.x + (pos.x - target.x) * f, y = target.y + (pos.y - target.y) * f, z = target.z + (pos.z - target.z) * f, [u, v] = lo(x, z), top = b.c[1] + b.h[1] + .25; if (y < top && Math.abs(u) < b.h[0] + .2 && Math.abs(v) < b.h[2] + .2) { if ((b.h[0] < .8 || b.wall && b.h[1] > 1) && f > .3) { const g = (k - 1.6) / N; pos.set(target.x + (pos.x - target.x) * g, target.y + (pos.y - target.y) * g, target.z + (pos.z - target.z) * g); } else pos.y = Math.max(pos.y, target.y + (top - target.y) / f, top); break; } } }   // over a parked car or a box, not through it
    // fixed steps, not a share of the boom: a mapped wing can be a metre or two wide
    const len = Math.hypot(pos.x - target.x, pos.y - target.y, pos.z - target.z), M = Math.min(90, Math.max(14, Math.ceil(len / .6)));
    for (let k = 1; k <= M; k++) {
      const f = k / M, x = target.x + (pos.x - target.x) * f, y = target.y + (pos.y - target.y) * f, z = target.z + (pos.z - target.z) * f, rec = this.bi.inside(x + ox, z + oz);
      if (rec && y < this.groundAt(x + ox, z + oz) + (rec.b.h || 10) + (rec.b.rs === 'gabled' ? rec.b.rh || 2.4 : .6)) { const g = Math.max(Math.min(.1, 1.2 / (len || 1)), f - (len / M + .5) / (len || 1)); pos.set(target.x + (pos.x - target.x) * g, target.y + (pos.y - target.y) * g, target.z + (pos.z - target.z) * g); this.stats.boomHits = (this.stats.boomHits || 0) + 1; return; }
    }
  }
  /* backed into a narrow yard or an alley: the camera climbs over your head and looks along the ground in front of you, instead of ending up in your head */
  craneAt(eye, yaw, pitch, up, dist, e, pos) { const k = Math.min(1, up) * .4, d = raised(dist, up), h = Math.cos(pitch + up) * d; e.set(eye.x - Math.sin(yaw) * k, eye.y, eye.z - Math.cos(yaw) * k); pos.set(e.x + Math.sin(yaw) * h, e.y + Math.sin(pitch + up) * d, e.z + Math.cos(yaw) * h); return pos; }
  rise(eye, c, dist, dt) {
    if(!this.skate?.active&&!this.driving&&!this.god&&!this.home&&!this.walker.swimming&&(this.walker.m||this.walker.c||!this.walker.onGround))return this.up||0;
    const on = !this.driving && !this.god && !this.home && !this.inShop && !this.tour.mode && !this.launch.root.visible && !this.knocked && !this.walker.c && !this.walker.swimming && !this.aim.armed; if (!on) this.upW = 0; else if (!(this.upN = ((this.upN || 0) + 1) % 5)) { const v = this.upV ||= new THREE.Vector3(), e = this.upE ||= new THREE.Vector3(); this.upW = overhead(p => { this.craneAt(eye, c.yaw, c.pitch, p - c.pitch, dist, e, v); this.boom(e, v); return v.distanceTo(e); }, c.pitch, dist, this.upW); }
    this.up = (this.up || 0) + ((this.upW || 0) - (this.up || 0)) * (1 - Math.exp(-(this.upW ? 5 : 3) * dt)); return this.up < .004 ? 0 : this.up;
  }
  traversalArm(eye,pos,dt){
    const live=!this.skate?.active&&!this.driving&&!this.god&&!this.home&&!this.inShop&&!this.knocked&&!this.tour.mode&&!this.walker.swimming;
    if(!live){this.traverseCamDistance=null;return;}
    const arm=eye.distanceTo(pos),moving=this.walker.m||this.walker.c||!this.walker.onGround,prev=this.traverseCamDistance??arm;
    // Never expand past the collision-resolved location. Inward changes
    // remain immediate; clearance returning during a climb eases outward.
    if(moving&&arm>prev+3*dt&&arm>.001)pos.lerpVectors(eye,pos,(prev+3*dt)/arm);
    this.traverseCamDistance=eye.distanceTo(pos);
  }
  /* somebody between you and the camera: it eases in past them, and out again when they have gone */
  bystand(eye, pos, dt) {
    let want = 1; if (!this.driving && !this.tour.mode && !this.launch.root.visible && !this.home) { const ox = this.origin.x, oz = this.origin.z, l = this.byst ||= []; l.length = 0; for (const a of this.sim.actors.values()) if (a.kind === 'ped' && a.tier === 'near' && !a.gone && !a.dead && !(a.down > this.sim.time) && Math.abs(a.x - ox - eye.x) < 8 && Math.abs(a.z - oz - eye.z) < 8) l.push({ x: a.x - ox, z: a.z - oz, y: this.actorFloor(a.x, a.z, a) }); if (l.length) want = past(eye.x, eye.y, eye.z, pos.x, pos.y, pos.z, l); }
    const k = this.byK ?? 1; this.byK = k + (want - k) * (1 - Math.exp(-(want < k ? 9 : 2.6) * dt)); if (this.byK < .995) pos.lerpVectors(eye, pos, this.byK);
  }
  /* The + menu in the world: everything lands on the street in front of you, not on Core's island. */
  spawnItem(what, dist = 6) {
    if (!this.ready || this.god) return { ok: false, msg: 'Walk somewhere first. The world is still loading.' };
    const w = this.walker, a = this.a, d = Math.max(2, Math.min(30, +dist || 6)), yaw = this.brawl.camYaw(), x = w.x + Math.sin(yaw) * d, z = w.z + Math.cos(yaw) * d, ox = this.origin.x, oz = this.origin.z;
    const CARS = { coupe: 'sports', compact: 'sedan', utility: 'bakkie' };
    if (['brawler', 'heavy', 'dummy'].includes(what)) { const e = a.combat.add(what, x - ox, z - oz, yaw + Math.PI, { y: this.groundAt(x, z) }); e.noRespawn = false; this.say(what[0].toUpperCase() + what.slice(1) + ' ahead', 1800); return { ok: true, msg: what }; }
    if (CARS[what]) { if (this.driving) return { ok: false, msg: 'Get out of the car first (F).' }; const c = this.car; c.x = x; c.z = z; c.yaw = w.yaw + Math.PI / 2; c.speed = 0; c.y = this.groundAt(x, z); c.root.visible = true; c.setClass(CARS[what]); this.say(c.cls.name + ' ahead · F to get in', 2400); return { ok: true, msg: what }; }
    if (what === 'ramp') { const base = this.groundAt(x, z), yy = this.driving ? this.car.yaw : yaw; this.ramps.add(x, z, yy, base); this.say('Ramp placed · T for another', 1800); return { ok: true, msg: what }; }
    if (what === 'health') { a.player.hp = a.player.maxHp || 120; this.say('Health restored', 1500); return { ok: true, msg: what }; }
    if (what === 'ammo') { this.brawl.arsenal.reload && this.brawl.arsenal.reload(); this.say('Ammo topped up', 1500); return { ok: true, msg: what }; }
    if (what === 'crate' || what === 'barrel' || what === 'boulder') { const rad = what === 'boulder' ? 1.1 : what === 'crate' ? 0.5 : 0.45, g = this.groundAt(x, z); a.boulders.add(x - ox, g + rad * 1.05 + 0.4, z - oz, rad, undefined, what); return { ok: true, msg: what }; }
    this.brawl.spawnGun(what, d); return { ok: true, msg: what };
  }
  /* Traffic hits people. A moving car that reaches a pedestrian knocks them down (a real ragdoll when they are in the rigged crowd), and one that reaches YOU on foot sends you flying. */
  trafficHits() {
    if (this.driving || this.god || this.tour.mode || this.launch.root.visible) { this.sim.trafficHits(null, this.brawl); return; }
    const hit = this.sim.trafficHits({ x: this.walker.x, z: this.walker.z, y:this.walker.y }, this.brawl); if (hit) this.hitPlayer(hit.car, hit.sp);
  }
  /* your car met something solid, n = how hard, 0..1 */
  onImpact(n = 1, into = 0, nx, nz) { if (this.flair && into > 4) this.flair.bang = true; if (nx != null && into > 3 && (this.driving||this.carCoasting)) this.crash?.wall(this.car, into, nx, nz);
    const T = performance.now(); if (T < (this.bangT || 0)) return; this.bangT = T + 180; const a = this.a, c = this.car, pos = { x: c.x - this.origin.x, y: c.y + .6, z: c.z - this.origin.z };
    a.fx?.play?.(n > .6 ? 'rock' : n > .3 ? 'crate' : 'thud', .35 + .65 * n, pos); if (n > .25) a.hap?.(); if (n > .5) this.sim.events.emit('crash', c.x, c.z, { strength: n, radius: 45, ttl: 20, by: 'wall' });
  }
  hitPlayer(car, sp, by = 'a car') {
    const a = this.a, P = a.player, T = this.sim.time; if ((this.hurtT || 0) > T || this.knocked) return; this.hurtT = T + 2;
    const nx = Math.sin(car.yaw), nz = Math.cos(car.yaw), imp = 70 * Math.min(10, 2.5 + sp * 0.75);
    a.hitphys.hit(P, { from: { x: P.pos.x - nx * 2, z: P.pos.z - nz * 2 }, dir: { x: nx, z: nz }, impulse: imp, kind: 'prop', knock: true });
    P.hp = Math.max(1, (P.hp || 120) - Math.round(sp * 3.2)); this.sim.events.emit('crash', this.walker.x, this.walker.z, { strength: Math.min(1, 0.4 + sp / 18), radius: 45, ttl: 25, by: 'traffic' });
    this.say('Hit by ' + by + ' · ' + Math.round(P.hp) + ' HP left', 2600); try { a.hap && a.hap(); } catch (e) { void e; }
  }
  // ---------- per frame ----------
  update(dt, inp, now) {
    this.radio.checkLive(); this.shell.tv.tick();
    if (!this.frame) return; // The coastal spawn tile can still be loading.
    const a = this.a, c = a.cam, w = this.walker; this.sim.time += 0;
    if (!this.ready && !this.active) return;
    if (this.ready && this.shell.computer.opened) { this.skate.clearInput(); this.minds?.clearLabels(); if (!this.home) this.shell.computer.close(false); this.audio?.pause(); this.radio.update(dt); return; }
    if (this.ready && this.shell.radioPicker) { this.skate.clearInput(); this.minds?.clearLabels(); this.audio?.pause(); this.radio.update(dt); this.shell.liveRadio(); return; }
    if (this.ready && (this.play.panel || this.shell.paused || a.map?.el?.classList.contains('on'))) { this.skate.clearInput(); this.minds?.clearLabels(); this.audio?.pause(); this.radio.update(dt); if (!this.life.daily.own.placeFitting(a.camera) && this.talkcam.place(a.camera, dt)) this.eyes.bare(false); return; }
    // sky time and night windows
    tickDayClock(this,dt);
    (this.climate ||= new Climate(this)).update(dt);
    { const q = this.tileAt(w.x, w.z)?.data; lightCars(a.env, a.weather.wet, q && (!q.country || q.town) ? 1 : 0, dt); }
    if (a.scene.fog) {
      const elevation=a.env.shared.uSun.value.y;
      const gold=Math.exp(-((elevation/.26)**2))*a.env.day;
      this.sunField?.update(a.env.lightDir); a.scene.fog.density = (this.god ? .00011/(1+this.god.dist/6000)**2 : (this.horizon ? .000112 : .000155)+.000045*gold) * (this.summit.active ? this.summit.fogMul : this.ranger.fogMul);
      const air=this.look?.air, haze=this.climate.fog(), grey=clamp((haze-1)/2,0,1)*a.env.day; a.scene.fog.density*=(air?.density??1)*haze;
      a.scene.fog.color.setRGB((.012+.48*a.env.day+.56*gold)*(air?.color[0]??1),(.018+.58*a.env.day-.12*gold)*(air?.color[1]??1),(.04+.72*a.env.day-.52*gold)*(air?.color[2]??1)); if(grey)a.scene.fog.color.lerp(new THREE.Color(.27,.31,.35),grey*.85).multiplyScalar(1-.42*(a.env.gloom||0)*a.env.day);
      { const n=(1-a.env.day)*(this.town||0), c=a.scene.fog.color; c.r+=.030*n; c.g+=.015*n; c.b+=.004*n; }   // town light hanging in the air
    }
    this.breathe(dt);
    if (a.bchars) a.bchars.soak = this.home || this.driving || this.inStore?.(.3) ? 0 : Math.max(this.climate.wet || 0, 0); { const v = this.driving ? Math.abs(this.car.speed) : 0, perf = a.perfLevel || 0; this.fast = v > (this.fast ? 9 : 12); this.rig.spare(this.fast, perf); if (a.bchars) { a.bchars.hurry = this.driving && v > 3; a.bchars.max = Math.max(4, Math.round((a.bchars.most ||= a.bchars.max) * (1 - .2 * perf))); } } a.bchars?.step(dt);   // the shared realistic people: you and the nearest pedestrians
    this.clutter?.update(dt); this.stage?.update(dt); this.fences?.update(); this.pylons.update(this.focus()); (this.trains ||= new Trains(this)).update(Math.min(dt, .1));
    if (this.flora.near.parent !== this.group) this.group.add(this.flora.near); this.flora.near.visible = this.floraOn !== false; { const f = this.focus(); this.flora.follow(f.x - this.origin.x, f.z - this.origin.z, this.origin); }
    windU.uTime.value += dt; windU.uWindy.value = 0.35 + a.env.p.wind * 1.6;
    this.frameN = (this.frameN || 0) + 1; { const g = a.governor, j0 = performance.now(); this.runJobs(jobBudget(g?.cpu || 0, this.jobTook || 0, Math.abs(this.leadV || 0))); this.jobTook = (this.jobTook || 0) * .9 + (performance.now() - j0) * .1; }
    const fade = [...this.tiles.values()]; for (const t of fade) if (t.mats.length) fadeIn(t.mats, Math.max(dt, Math.min(.5, (performance.now() - (this.fadeAt || 0)) / 1000))); this.fadeAt = performance.now(); this.art.update(dt);
    if (this.ready) {
      if(this.startupPending)inp={...inp,mx:0,mz:0,run:false,jump:false,handbrake:true};
      this.t.stream += dt; if (this.t.stream > 0.25) { this.t.stream = 0; this.stream(); this.storeTick(); }
      const yaw = c.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw); let mvx = fx * inp.mz + rx * inp.mx, mvz = fz * inp.mz + rz * inp.mx;
      const dtc = Math.min(dt, 0.05); if (this.ui_blocked || this.driving || this.tour.mode || this.knocked) this.stride.rest();
      const key=a.input.keys.has('u');
      if(key&&!this.panelKey&&!this.startupPending)this.panel();
      this.panelKey=key;
      const swimming=w.swimming; this.afloat.dive(dtc,inp);
      if (this.skate.active && this.skate.invalid()) this.skate.stop(true);
      if(this.startupPending){w.vx=w.vz=w.vy=w.speed=0;this.car.speed=0;this.stride.rest();inp.jump=false;} else if (this.life.daily.law.struggle) {
        w.vx = w.vz = w.speed = 0;
        if (this.driving) this.car.speed = 0;
        inp.jump = false;
      } else if (this.skate.active) { if (!this.ui_blocked) this.skate.step(dtc, inp); else this.skate.clearInput(); inp.jump=false; if(!this.abandonedCar)this.car.update(dtc,0,0,true,this); }
      else if (this.god) this.flyGod(dt, inp, mvx, mvz);
      else if (this.tour.mode) {
        if (!this.ui_blocked && !a.map?.el?.classList.contains('on')) this.tour.step(dtc,inp);
        inp.jump = false;
      }
      else if(this.launch.root.visible)this.launch.step(this,dtc,inp);
      else if (this.driving && this.life.rides.on) { this.life.rides.step(dtc); if (this.life.rides.on) { w.x = this.car.x; w.z = this.car.z; w.y = this.car.y; w.yaw = this.car.yaw; w.vx = w.vz = 0; } }   // once you are out, this.car is your own again, back where you left it
      else if (this.driving) {
        const k = a.input.keys; const car = this.car, ahead = Math.max(2, Math.abs(car.speed) * 0.35);
        if (!this.god && (this.tilePending(car.x, car.z) || this.tilePending(car.x + Math.sin(car.yaw) * ahead, car.z + Math.cos(car.yaw) * ahead))) { car.speed = 0; car.lat = 0; car.vy = 0; this.holding = 1; }   // wait for the road ahead to arrive
        else { this.holding = 0; { const v = car.speed, s = Math.sign(v), far = v * v / 14 + 12, d = Math.abs(v) > 3 ? this.openAhead(car.x, car.z, Math.sin(car.yaw) * s, Math.cos(car.yaw) * s, far) : Infinity; if (d < far) car.speed = s * Math.min(Math.abs(v), Math.max(2, easeOff(d))); }   /* streets still on their way: ease off in time, never stop dead */ if (!this.life.rides.on) (this.sim.crash = this.crash ||= new Crashes(this)).before(dtc); (this.flair ||= new Flair(this)).push(inp.run && inp.mz > 0 && !this.ui_blocked); if(this.boarding?.moving)car.update(dtc,0,0,false,this);else if(!this.boarding || this.boarding.time>.97)car.update(dtc, this.life.daily.dry && (inp.mz > 0 || car.speed < 0.5) ? 0 : clamp(inp.mz, -1, 1), -clamp(inp.mx, -1, 1), (k.has(' ') || inp.handbrake), this); }
        this.stuck = (Math.abs(this.car.speed) < 0.6 && Math.abs(inp.mz) > 0.5) ? (this.stuck || 0) + dtc : 0;
        if (this.stuck > 2 && !this.hinted) { this.hinted = true; this.say('Stuck? Press R to put the car back on the road.', 4000); } else if (this.stuck === 0) this.hinted = false;
        if (k.has('r') && !this.rDown) { this.rDown = true; this.recoverCar(); } else if (!k.has('r')) this.rDown = false;
        if (k.has('t') && !this.tDown) { this.tDown = true; this.spawnItem('ramp', 12); } else if (!k.has('t')) this.tDown = false;
        w.x = this.car.x; w.z = this.car.z; w.y = this.car.y; w.yaw = this.car.yaw; w.vx = w.vz = 0;
      } else if (this.shell.tv.seated) { this.shell.tv.holdSeat(); inp.jump = false; } else if (this.sitting.on) { this.sitting.hold(dtc, inp.mx, inp.mz); inp.jump = false; } else if (this.life.gyms.holds() || this.law?.theft.holds()) { w.vx = w.vz = w.vy = 0; w.speed = 0; w.onGround = true; inp.jump = false; } else if (this.knocked || this.boarding || this.ko.scene || this.indoors.stations.on || this.life.daily.law.led) { w.vx = w.vz = 0; w.speed = 0; } else if (!this.ui_blocked) { w.mul = this.summit.active ? this.summit.walkMul() : this.ranger.walkMul() * this.life.gyms.pace(); if (!this.god && this.tilePending(w.x + mvx * 1.6, w.z + mvz * 1.6)) { w.vx = w.vz = 0; w.speed = 0; this.holding = 1; } else { this.nearN = (this.nearN || 0) + 1; { const q = this.hug.step(dtc, mvx, mvz, inp); if (q) { mvx = q.x; mvz = q.z; } } w.face = this.hug.face ?? this.brawl.facing(); (w.pad ||= {}).x = inp.mx; w.pad.y = inp.mz; this.roofs.update(dtc); if (w.c || w.m) this.brawl.holster(); w.mul *= this.brawl.hold(); { const l = Math.hypot(mvx, mvz), d = l > .1 ? this.openAhead(w.x, w.z, mvx / l, mvz / l, 9, 9) : 9; if (d < 9) w.mul *= Math.max(.05, Math.min(1, easeOff(d, 3.5, 1.7) / 6.7)); } const go = this.stride.step(dtc, mvx, mvz, { mode: this.shell.ui?.sprint, held: inp.run, slow: w.duck && !inp.run || !!a.input.mv.walk || !!(this.summit.active && this.summit.climbing), calm: !!this.home || !!w.c, aim: this.brawl.aiming || w.face !== null, can: this.summit.active ? this.summit.canRun() : this.ranger.canRun() }); w.top = go.top; w.auto = go.auto; if (inp.jump && this.brawl.tryRoll(mvx, mvz)) inp.jump = false; w.update(dtc, this.brawl.roll ? 0 : mvx, this.brawl.roll ? 0 : mvz, go.run, inp.jump, this.home || this); this.bumps.update(dtc); } inp.jump = false; if(!this.abandonedCar)this.car.update(dtc, 0, 0, true, this); }
      if (!this.skate.active && !this.god && !this.tour.mode && !this.launch.root.visible && !w.swimming && !w.m && !this.sitting.on) { const fl = this.groundAt(w.x, w.z, w.y); if (w.y < fl - 0.4) { w.y = fl; w.vy = 0; if (this.driving) this.car.y = fl; } }   // never end a frame below the surface you stand on
      if (!this.driving && !coastAbandoned(this,dtc)) this.car.speed *= Math.exp(-3 * dtc);
      // origin rebasing keeps every GPU coordinate small, no matter how far the player has travelled
      { const fo = this.focus(); if (!this.storeActive && Math.hypot(fo.x - this.origin.x, fo.z - this.origin.z) > 1500) this.rebase(Math.round(fo.x / 1000) * 1000, Math.round(fo.z / 1000) * 1000); }
      this.t.frame = (this.t.frame || 0) + dt; if (this.t.frame > 1) { this.t.frame = 0; this.frameCheck(); if (this.sunField) { inShadowAll(a.character.root); for (const ac of this.rig.map.values()) if (ac.char?.root || ac.character?.root) inShadowAll((ac.char || ac.character).root); } }
      this.placeFar(); this.roofHangouts?.update(dt); this.ramps.update(this.origin); this.doorTick(dt);
      { const tk = a.input.keys.has('t'); if (!this.startupPending && !this.skate.active && !this.driving && tk && !this.tDown && !this.ui_blocked) this.spawnItem('ramp', 8); if (!this.driving) this.tDown = tk; }
      this.flair?.update(dt); (this.onlookers ||= new Onlookers(this)).update(dt); (this.wits ||= new Wits(this)).update(Math.min(dt, .1)); (this.lives ||= new Lives(this)).update(Math.min(dt, .1)); this.folk.update(dt); (this.minds ||= new Minds(this)).update(dt); (this.precincts ||= new Precincts(this)).update(dt); this.summit.update(dt, inp); this.ranger.update(dt, inp);
      this.sim.carsNear??=(x,z)=>this.clutter?.carsNear(x,z)||[];this.sim.mine??=u=>this.underMine(u);this.sim.origin=this.origin;this.sim.hour=a.env.p.time;this.sim.kit.night=this.dark;this.sim.others??=()=>[...(this.life?.foes||[]).map(f=>f.who),...(this.police?.officers||[]).map(o=>o.who)];this.sim.rain=a.weather?.rain||0;this.sim.doors??=(x,z)=>{const t=this.tileAt(x,z),l=t?.doors;if(!l?.length)return null;if(!t.doorCells){t.doorCells=new Map();for(const d of l){const k=Math.floor(d.x/20)+','+Math.floor(d.z/20);(t.doorCells.get(k)||t.doorCells.set(k,[]).get(k)).push(d);}}const o=[],i=Math.floor(x/20),j=Math.floor(z/20);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)o.push(...(t.doorCells.get((i+u)+','+(j+v))||[]));return o;};this.sim.actorFloor=(a)=>this.actorFloor(a.x,a.z,a); this.sim.obs = this.driving ? this.car : this.tour.mode === 'bike' ? this.tour.physics : null; this.sim.foot = this.driving || this.tour.mode ? null : this.walker; this.sim.parked = !this.driving && this.car?.root.visible ? this.car : null; this.sim.populationReady??=(x,z)=>!this.tilePending(x,z);this.sim.admissionOpen=!!this.startupPending||this.waking>0;this.sim.update(dt, w.x, w.z,a.camera); (this.umbrellas ||= new Umbrellas(this)).prepare(Math.min(dt, .1)); (this.sim.crash = this.crash ||= new Crashes(this)).update(Math.min(dt, .05)); this.rig.update(dt); this.sim.promoteImpact??=s=>this.rig.impact(s); this.trafficHits(); if ((this.driving || this.abandonedCar) && !this.life.rides.on) { const h = this.sim.hitByVehicle(this.car, this.brawl); h.cars += this.crash.told || 0; this.crash.told = 0; if (h.cars + h.peds) this.say(!this.driving ? 'Your unattended car collided.' : h.peds ? 'You hit someone.' : 'You hit a car.', 2500); } this.sim.render(this.origin.x, this.origin.z, (x,z,actor)=>this.actorFloor(x,z,actor),a.camera); this.umbrellas.render(); this.minds.render();
      (this.audio || (this.audio = new CityAudio(this.a, this))).update(dt);
      (this.law || (this.law = new Law(this))).update(dt); (this.police || (this.police = new Police(this))).update(dt); if(!this.startupPending){this.life.update(dt);if(chapterHere(this)){chapterCycle(this);if(this.skate.active||this.tour.item?.chapterOne&&this.tour.mode==='bike'){const p=this.walker,prior=this.chapterRideAt;this.chapterRideAt={x:p.x,z:p.z};if(prior){const d=Math.hypot(p.x-prior.x,p.z-prior.z);if(d<6)this.chapterRide=(this.chapterRide||0)+d;}if(this.chapterRide>30)chapterEvent(this,'rode');}else this.chapterRideAt=null;}} { const f = this.focus(); (this.hospitals ||= new Hospitals(this)).update(dt, f.x, f.z); }
      if (this.profile) (this.lev || (this.lev = new LeviathanUI(this))).update(dt);
      if (w.swimming && !(w.dive > .5) && w.speed > .5 && (this.strokeTimer = (this.strokeTimer || 0)-dtc) <= 0) {
        this.strokeTimer = .52 / Math.max(1,w.speed*.7);
        this.strokeSide = -(this.strokeSide || 1);
        const side = this.strokeSide*.38;
        { const ax=w.x+side*Math.cos(w.yaw)+Math.sin(w.yaw)*.7,az=w.z-side*Math.sin(w.yaw)+Math.cos(w.yaw)*.7; this.ocean.water.splash(ax-this.origin.x,az-this.origin.z,.12); this.afloat.toss(ax,this.waterTop(ax,az),az,2+Math.round(w.speed*2),.8+w.speed*.3,.5,w.vx*.4,w.vz*.4,.05); }
      }
      if(!swimming&&w.swimming){
        this.afloat.splash(w.x,w.z,Math.min(2.4,.8+Math.max(0,-w.vy)*.25));
        if (!this.home) this.say('Hold C to dive · F for a speedboat');
      }
      this.car.apply(this.origin.x, this.origin.z,this);
      this.trespass.update(dtc); this.ko.update(dtc); this.indoors.stations.update(dtc); this.homes.update(dtc); this.wakeAtHome(dtc); this.indoors.update(dtc); this.indoors.deeds.arrange.update(dtc); this.indoors.hotels.update(dtc); this.flow.update(dtc); this.nightDrive.update(this,dtc); this.venues.update(dtc); this.radio.update(dtc); this.streetlife.update(dtc); if(this.lift>0){ if(this.home)this.lift=0; else if((this.lift-=dtc)<=0){ this.lift=0; this.say('The lift is not working. Try again closer to Bree Street.',4000); } else if(suiteReady(this)) this.upstairs(); }
      { const n = clamp((this.dark - .5) * 3, 0, 1); for (const t of this.tiles.values()) { if (t.bulbs) t.bulbs.visible = n > 0.02; } if (this.bulbMat) { this.bulbMat.uniforms.uNight.value = n; this.bulbMat.uniforms.uPx.value = a.renderer.domElement.height * 1.3; } if (!this.beams && n > .02 && this.driving) this.beams = new Beams(this); if (this.beams) { this.beams.eye = a.camera.position; this.beams.update(a.renderer.domElement.height * 1.3,dt); } }
      { const g = this.grass, on = !this.god && !this.home && this.tour.mode !== 'plane' && this.floraOn !== false; g.mesh.visible = on; if (on) { const f = this.focus(), T = this.T, r = 36; let key = this.regionKey || 'wild'; for (const [i, j] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { const t = this.tileAt(f.x + i, f.z + j); key += grassGroundReady(t) ? '|' + t.key : '|'; } void T; if (g.sig !== key && !(g.sig || '').startsWith(this.regionKey || 'wild')) g.key = ''; g.sig = key; g.update(f.x, f.z, this.origin.x, this.origin.z, this.grassWorld ||= { height: (x, z) => grassSupport(this,x,z), clear: (x,z,r) => grassRoadClear(this,x,z,r), kind: (x, z) => this.clutter?.floorAt(x, z) != null ? 0 : Math.min(this.stage?.lawn(x, z) ?? 1, this.grassKind(x, z)) }, this.look.grass, key); const b = this.blades; b.mesh.visible = !this.driving || Math.abs(this.car.speed) < 14; if (b.mesh.visible) { if (!g.key || b.sig !== key) b.key = ''; b.sig = key; b.update(f.x, f.z, this.origin.x, this.origin.z, this.grassWorld, this.look.grass, key); } } else this.blades.mesh.visible = false; } if(!this.startupPending)this.play.update(dt);this.cape.update();(this.icons ||= new Icons(this)).update(dt);

    }
    // character, Core's player mirror (so the store's door and shelves keep working), camera
    /* just set down somewhere, by a journey, a door or a load: the ground may still be on its way, so the first drop does not hurt and a body left behind does not pull you back */
    if (Math.hypot(w.x - (this.wasX ?? 1e9), w.z - (this.wasZ ?? 1e9)) > 30) { this.softT = performance.now() + 3000; const P0 = a.player; if (P0 && P0.state !== 'dead' && (P0.fall || P0.state === 'down' || P0.state === 'getup')) { P0.clearFall?.(); P0.state = 'free'; P0.stateT = 0; P0.vel.set(0, 0, 0); P0.pos.set(w.x - this.origin.x, w.y + .02, w.z - this.origin.z); P0.prev?.copy(P0.pos); } } this.wasX = w.x; this.wasZ = w.z;
    { const P0 = a.player, dn = physicalBodyOwns(this, P0); if (dn) { w.x = P0.pos.x + this.origin.x; w.z = P0.pos.z + this.origin.z; w.y = P0.pos.y; a.character.root.visible = true; } this.knocked = dn; if (dn) { this.skate.stop(true); w.c = w.m = null; } }   // run over: the player's own body is a ragdoll now, the walker follows it until you are up
    const px = w.x - this.origin.x, pz = w.z - this.origin.z;
    const contact = this.contact, bike = this.tour.mode === 'bike';
    contact.visible = this.ready && !this.god && !this.home && !w.swimming && !this.launch.root.visible &&
      (this.driving ? !this.car.air : bike ? !this.tour.physics.air : !this.tour.mode && w.onGround);
    if (contact.visible) {
      const ride = this.driving ? this.car : bike ? this.tour.physics : null;
      contact.position.set(px,w.y+.155,pz);
      contact.rotation.set(ride?.pitch || 0,w.yaw,-(ride?.roll || 0),'YXZ');
      contact.scale.set(this.driving ? 1.52 : .58,1,this.driving ? 2.98 : bike ? 1.32 : .69);
    }
    if (!this.knocked) {
    const boating=this.launch.root.visible;
    if(!this.driving||this.god||this.ko.rescue.hidden||this.indoors.stations.hidden||this.tour.mode)releasePlayerCar(this);
    a.character.root.visible = !this.driving && !this.god && !this.ko.rescue.hidden && !this.indoors.stations.hidden;
    if (this.skate.active) this.skate.draw(a.character,dt);
    else if (this.tour.mode) this.tour.draw(a.character,dt);
    else if(this.driving&&!this.boarding&&!this.god&&!this.ko.rescue.hidden&&!this.indoors.stations.hidden){posePlayerInCar(this,dt);}
    else if(boating){
      const hull=this.launch.root;
      hull.position.set(px,w.y,pz);
      a.character.root.position.set(...this.launch.c.seat).applyQuaternion(hull.quaternion).add(hull.position);
      a.character.root.quaternion.copy(hull.quaternion);
      a.character.update(dt,{act:'sit',actT:2,actHold:true,onGround:true,speed:0});
    }else if(this.shell.tv.seated||this.sitting.on){
      a.character.root.position.set(px,w.y,pz);a.character.root.rotation.set(0,w.yaw,0);
      a.character.update(dt,{act:'sit',actT:2,actHold:true,onGround:true,speed:0});
    }else{
    a.character.root.rotation.z=0;
    const swim=this.driving?0:(w.swim||0);
    const flat=Math.min((w.speed+Math.abs(w.dv||0)*(w.dive>.2?1:0))/1.5,1); a.character.root.rotation.x=swim*(.16+1.1*flat+(w.dive>.2?.55*(1-flat):0)+(w.dive>.2?clamp(w.dv||0,-1,1)*.42:0));
    a.character.root.position.set(px, w.y+(this.home?.waterAt?.64:.83)*swim*flat, pz); a.character.root.rotation.y = this.eyes.turn(w.yaw); const cst = this.ready && !this.driving ? this.brawl.charState(w) : w.speed; this.life.daily.pose(cst);this.life.samples?.pose(cst); if (cst && typeof cst === 'object' && !cst.act) { if (w.slide) { cst.act = 'slide'; cst.actT = w.slide.t; cst.actHold = true; cst.hands = null; } else if (w.duck) { cst.crouch = true; cst.stance = Math.min(cst.stance || 0, .3); } } { const ch = a.character; if (w.c) { ch.poser = this.wallPose ||= (k, t) => w.c && holdWall(k, w.c, t, this.origin.x, this.origin.z); } else if (ch.poser && ch.poser === this.wallPose) ch.poser = null; } a.character.update(dt, cst, w.onGround, 0, w.vy); this.life.daily.late(w.yaw);this.life.samples?.late();
    }
    a.player.pos.set(px, w.y, pz); a.player.yaw = w.yaw; a.player.vel.set(0, 0, 0);
    }
    poseDoor(this,dt);
    const target = this.driving ? new THREE.Vector3(px, w.y + (this.car.soft || 0) + Math.max(1.05, this.car.H ? this.car.H * .72 : 1.12), pz) : new THREE.Vector3(px, w.y + (this.knocked ? .4 : 1.45 - (w.low || 0) * .62), pz); if (this.god) c.target.set(this.god.x - this.origin.x, Math.max(0, this.heightAt(this.god.x, this.god.z)), this.god.z - this.origin.z);
    const vehicle=this.tour.mode?this.tour:this.launch.root.visible?this.launch:this.driving?this.car:this.skate.active?w:null;
    const wheelsCam = this.driving && !this.god && vehicle === this.car, DC = this.driveCam ||= new DriveCam(); if (wheelsCam) c.yaw = DC.yaw(c, this.car, this.lastYaw ?? c.yaw, dt); else DC.leave();
    if (vehicle && !wheelsCam && !this.god && Math.abs(c.yaw - this.lastYaw) < 1e-4 && Math.abs(vehicle.speed) > 2) { const want = vehicle.yaw + Math.PI; let d = ((want - c.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; c.yaw += d * (1 - Math.exp(-2.2 * dt)); }
    /* the driving view settles low behind the car, and leaves you alone for a moment after you move it yourself */
    if (this.driving && !this.god) { if (this.lastPitch !== undefined && Math.abs(c.pitch - this.lastPitch) > 1e-4) this.pitchT = 2.5; else this.pitchT = Math.max(0, (this.pitchT || 0) - dt); if (!this.pitchT && Math.abs(this.car.speed) > 2) c.pitch += ((this.camLow ?? .15) - c.pitch) * (1 - Math.exp(-2.4 * dt)); this.lastPitch = c.pitch; } else this.lastPitch = undefined;
    this.lastYaw = c.yaw;
    this.eyes.update(Math.min(dt, .05)); this.aim.update(Math.min(dt, .05)); if (this.knocked && !this.driving && !this.god) this.watchBody(dt); else this.fallen = null;
    const pullback = this.driving ? Math.min(2.2,Math.abs(this.car.speed)*.077) : 0;
    this.chase = (this.chase || 0) + (pullback - (this.chase || 0)) * (1 - Math.exp(-3*dt));
    const dist = this.driving ? Math.max(c.dist, 6.4) + this.chase : (this.view = this.aim.place(c.dist)).dist;
    if (!this.god) {
      if (wheelsCam) DC.carry(c.target, target, this.car.x, this.car.z, dt, !!this.car.air); else c.target.lerp(target, 1 - Math.exp(-(14 + 14 * this.aim.out[0]) * dt));
    }
    if (this.driving) c.dist = Math.min(11, Math.max(6.4, c.dist)); if (this.tour.mode === 'plane') c.dist = Math.max(this.tour.item ? this.tour.item.c.dist * .6 : 16,c.dist); else if (!this.driving && !this.god && c.dist > (this.launch.root.visible ? 34 : 14)) c.dist = this.launch.root.visible ? 34 : 14;
    const cp = Math.cos(c.pitch), cam = a.camera; const V = this.driving || this.god ? { side: 0, up: 0, zoom: 0 } : this.view, eye = (this.eye ||= new THREE.Vector3()).set(c.target.x + V.side * Math.cos(c.yaw), c.target.y + V.up, c.target.z - V.side * Math.sin(c.yaw)); cam.position.set(eye.x + Math.sin(c.yaw) * cp * dist, eye.y + Math.sin(c.pitch) * dist, eye.z + Math.cos(c.yaw) * cp * dist); { const up = this.rise(eye, c, dist, dt); if (up) { this.craneAt(eye, c.yaw, c.pitch, up, dist, this.upE, cam.position); eye.copy(this.upE); } }
    const shop = !this.home && !this.driving && !this.god && !this.tour.mode && (!!this.life.stalls.inside(w.x, w.z, true) || !!this.stage?.room(w.x, w.z)); if (shop !== !!this.inShop) { this.inShop = shop; cam.near = shop ? .06 : .4; cam.updateProjectionMatrix(); if (!shop) a.character.root.visible = true; }   // a room this small is seen through your own eyes
    if (!this.god && !this.inStore(1)) { if (V.side > .05) this.boom(c.target, eye); this.boom(eye, cam.position); this.bystand(eye, cam.position, dt); }
    this.traversalArm(eye,cam.position,dt);
    if(w.swimming || this.launch.root.visible){const sea=this.waterTop(cam.position.x+this.origin.x,cam.position.z+this.origin.z);cam.position.y=w.swimming&&w.dive>.6?Math.min(cam.position.y,sea-.25):Math.max(cam.position.y,sea+.45);}
    const fl = this.heightAt(cam.position.x + this.origin.x, cam.position.z + this.origin.z) + (w.dive > .6 ? .35 : 0.9); { const low = this.driving || this.god || this.tour.mode || w.swimming ? fl : fl - .6; if (cam.position.y < low) { if (eye.y > low + .1 && c.pitch < .1) cam.position.lerp(eye, clamp((low - cam.position.y) / (eye.y - cam.position.y), 0, .92)); else cam.position.y = Math.max(cam.position.y, low); } }   /* looking up from low down: come closer, never into the ground */
    if (this.up > .004) { const k = Math.min(1, this.up); eye.x -= Math.sin(c.yaw) * 1.05 * k; eye.z -= Math.cos(c.yaw) * 1.05 * k; eye.y -= .5 * k; } cam.lookAt(eye); if (!this.god) { const f = (this.fov0 ||= cam.fov) - V.zoom + (this.flair?.zoom || 0) * 9 - (this.brawl?.down.zoom || 0) * 7 + DC.zoom(wheelsCam ? Math.abs(this.car.speed) : 0, this.car.push || 0, dt, this.calmView ??= matchMedia('(prefers-reduced-motion:reduce)').matches); if (Math.abs(cam.fov - f) > .02) { cam.fov = f; cam.updateProjectionMatrix(); } } if (this.god) this.godCam(); else if (cam.far !== 140000) { cam.far = 140000; cam.near = 0.4; cam.updateProjectionMatrix(); }
    const viewRoute=cameraRoute(a),first=cameraFirst(a),manualThird=viewRoute==='geo:foot'&&a.viewGesture?.choice==='third',back=!!a.viewGesture?.back&&!!viewRoute&&!viewRoute.endsWith(':board');
    let own=false,cabin=false;if(this.indoors.stations.frame(cam)){
      // after an arrest: station.js holds the camera
    }else if(this.home&&this.shell.tv.focusCamera(cam)){
      // Television-only camera: same world mesh/video, no avatar obstruction.
      a.character.root.visible=false;
    }else if(this.home&&this.shell.tv.seated){
      // The flat normally forces first person. A seated player gets a safe
      // over-the-shoulder view of avatar and television, inside the roof room.
      const H=this.home,D=Math.max(2.6,Math.min(3.8,c.dist)),ux=px+this.origin.x+Math.sin(c.yaw)*D*cp-H.x,uz=pz+this.origin.z+Math.cos(c.yaw)*D*cp-H.z,ca=Math.cos(H.angle),sa=Math.sin(H.angle),lx=Math.max(-5.15,Math.min(1.1,ux*ca-uz*sa)),lz=Math.max(-7.2,Math.min(5.7,ux*sa+uz*ca));
      cam.position.set(H.x-this.origin.x+lx*ca+lz*sa,Math.max(w.y+1.35,Math.min(H.y+3.1,w.y+1.55+Math.sin(c.pitch)*D)),H.z-this.origin.z-lx*sa+lz*ca);
      c.target.set(px-Math.sin(c.yaw)*2.2,w.y+1.12,pz-Math.cos(c.yaw)*2.2);cam.lookAt(c.target);a.character.root.visible=true;
    }else if(viewRoute==='geo:board'&&first&&boardingView(cam,a.character,c.yaw,c.pitch)){
      a.character.root.visible=false;own=true;
    }else if(viewRoute==='geo:car'&&first&&(cabin=cockpitView(cam,this.car.mesh,this.car.mesh?.userData.model,c.yaw,c.pitch,back,!!this.life.rides.on))){
      a.character.root.visible=false;
    }else if(viewRoute==='geo:climb'&&first){
      this.eyes.look(cam,c.target);
      const base=(this.climbEyeBase||=new THREE.Vector3()).set(px,w.y+1.61-(w.low||0)*.55,pz);
      traversalView(cam,a.character,base,c.yaw,c.pitch,(o,p)=>this.boom(o,p));
      own=true;cameraNear(cam,.045);
    }else if(viewRoute==='geo:foot'&&first){
      this.eyes.look(cam,c.target); own=true; cameraNear(cam,.045);
    }else if(this.home?.visit&&this.indoors.H&&(manualThird||this.aim.armed||this.scuffle(dt)>.02)){   /* with a gun out, or your fists up, you see yourself, over the shoulder, and never through a wall */
      const o=Math.max(manualThird?1:0,this.aim.armed?Math.min(1,this.aim.out[0]*1.4):0,this.scuffle(0)),i=this.aim.in[0],R=.42*o,B=(1.75-.55*i)*o,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),ex=px+R*cy,ez=pz-R*sy,OX=this.origin.x,OZ=this.origin.z,f0=this.indoors.reach(px+OX,pz+OZ,ex+OX,ez+OZ),x1=px+(ex-px)*f0,z1=pz+(ez-pz)*f0,x2=x1+sy*cp*B,z2=z1+cy*cp*B,f1=this.indoors.reach(x1+OX,z1+OZ,x2+OX,z2+OZ);
      cam.position.set(x1+(x2-x1)*f1,Math.min(this.home.base+this.indoors.head()-.12,w.y+1.62+Math.max(-.4,Math.sin(c.pitch)*B*f1*.6)),z1+(z2-z1)*f1);
      c.target.set(cam.position.x-sy*cp*3,cam.position.y-Math.sin(c.pitch)*3,cam.position.z-cy*cp*3);cam.lookAt(c.target);a.character.root.visible=f1*B>.75;
    }else if((this.home||this.inShop)&&!manualThird){
      this.eyes.look(cam,c.target); own=true;
    }
    else if (!this.driving && !this.god && Math.hypot(cam.position.x - px, cam.position.z - pz) < .72 && cam.position.y < w.y + 2.1) a.character.root.visible = false;   // backed against a wall: look past yourself, not through yourself
    let sightBlend=0; if(!this.driving&&!this.god&&this.eyes.place(cam)){own=this.eyes.k>.35;sightBlend=back?0:this.eyes.k;}
    if(viewRoute&&!cabin)cameraNear(cam,own ? .045 : (shop||this.home?.visit) ? .06 : .4);
    this.eyes.bare(own);
    if (this.talkcam.place(cam, dt)) { sightBlend=0; own = false; this.eyes.bare(false); }
    else {
      if(back&&!cabin){
        if(own)faceEye(cam,c.yaw,c.pitch,true);
        else rearBoom(cam,target,(t,p)=>{
          if(this.home?.visit&&this.indoors.H){
            const ox=this.origin.x,oz=this.origin.z,k=this.indoors.reach(t.x+ox,t.z+oz,p.x+ox,p.z+oz);
            p.lerp(t,1-k);p.y=Math.min(p.y,this.home.base+this.indoors.head()-.12);
          }else this.boom(t,p);
          p.y=Math.max(p.y,this.groundAt(p.x+this.origin.x,p.z+this.origin.z)+.3);
        });
      }
      this.life.night.lean(cam);
    }
    this.aim.draw(this.reticle,this.brawl.def(this.brawl.weapon),cam.fov,sightBlend);
    this.life.daily.inFront();
    if(!this.shell.tv.focused)this.play.camera(cam,dt,inp);
    this.life.haul.late();
    this.sea.position.set(cam.position.x, -0.4, cam.position.z); this.seaOrg?.value.set(cam.position.x + this.origin.x, cam.position.z + this.origin.z); this.afloat.update(Math.min(dt, .05)); this.ocean.update(dt, cam);
    if (this.ready && !this.god) { this.brawl.update(dt); this.graffiti.update(dt); this.ball.update(dt); (this.smash ||= new Smash(this)).update(Math.min(dt, .05)); (this.cover ||= new Cover(this)).update(Math.min(dt, .05)); (this.panes ||= new Glass(this)).update(dt); }
    this.brawl.closeView(cam);
    a.env.update(dt, cam, c.target); this.summit.late(); a.entities.tick(dt);
    this.shell.update(dt);
    this.t.hud += dt; if (this.t.hud > 0.3) { this.t.hud = 0; this.updateHud(); }
    this.t.save += dt; if (this.t.save > 12) { this.t.save = 0; this.save(); }
  }
  recoverCar() {
    const c = this.car, r = this.graph.nearest(c.x, c.z, 200, true) || this.wilds.roadAt(c.x,c.z,900); if (!r) return false;
    const e = r.edge; c.x = r.x; c.z = r.z; c.yaw = Math.atan2(e.b.x - e.a.x, e.b.z - e.a.z); c.speed = c.steer = c.lat = c.vy = c.rise = c.aLong = 0; c.air = false; c.y = this.groundAt(c.x, c.z); this.stuck = 0; return true;
  }

  // ---------- locked doors: houses are locked, you kick the door in ----------
  buildDoor(S, w, d, yaw, y) {
    this.disposeDoor();
    if (S.kind !== 'home') return;                                   // shops, offices, flats and warehouses are open; houses are locked
    const sx = Math.sin(yaw), cz = Math.cos(yaw), zd = d / 2 - 0.15, px = sx * zd, pz = cz * zd;
    const root = new THREE.Group(); root.position.set(px, y, pz); root.rotation.y = yaw;
    const pivot = new THREE.Group(); pivot.position.x = -0.75; root.add(pivot);
    const tone = [0x5b3a24, 0x2f4a3c, 0x7a2f2a, 0x2c3b52, 0x4b4b4b][Math.abs(S.id) % 5];
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.08), new THREE.MeshStandardMaterial({ color: tone, roughness: 0.6, metalness: 0.1 })); leaf.position.set(0.75, 1.15, 0); leaf.castShadow = true; pivot.add(leaf);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc8b070, roughness: 0.3, metalness: 0.8 })); knob.position.set(1.34, 1.05, 0.07); pivot.add(knob);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.03), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.35, metalness: 0.85 })); lock.position.set(1.34, 1.2, 0.05); pivot.add(lock);
    this.group.add(root);
    const broken = !!this.broken[S.id], hp = broken ? 0 : 3;
    this.door = { id: S.id, root, pivot, px, pz, yaw, y, hp, box: { c: [px, y + 1.15, pz], h: [0.75, 1.15, 0.1], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] }, shake: 0, swing: broken ? 1 : 0, t: 0, cool: 0 };
    pivot.rotation.y = broken ? 1.75 : 0; if (broken) { leaf.material.color.multiplyScalar(0.7); knob.visible = lock.visible = false; }
    this.door.parts = { leaf, knob, lock };
  }
  disposeDoor() {
    const D = this.door; if (!D) return; this.group.remove(D.root);
    D.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.door = null; this.hidePrompt();
  }
  /** the door the walker is standing at, when it is still locked */
  doorNear() {
    const D = this.door; if (!D || D.hp <= 0 || this.driving || this.home || this.god) return null;
    const w = this.walker, ox = this.origin.x, oz = this.origin.z, dx = w.x - ox - D.px, dz = w.z - oz - D.pz;
    return Math.hypot(dx, dz) < 2.1 && Math.abs(w.y - D.y) < 1.2 ? D : null;
  }
  kick() {
    const D = this.doorNear(); if (!D || D.cool > 0) return false;
    D.hp--; D.shake = 0.35; D.cool = 0.5; this.kickSound(D.hp <= 0);
    try { navigator.vibrate && navigator.vibrate(D.hp <= 0 ? [30, 40, 60] : 25); } catch {}
    this.say(D.hp <= 0 ? 'Door kicked in' : D.hp === 1 ? 'The frame is giving way' : 'Locked · kick it again', 1800);
    if (D.hp <= 0) { this.broken[D.id] = 1; D.swing = 0.0001; D.t = 0; D.parts.knob.visible = D.parts.lock.visible = false; }
    return true;
  }
  kickSound(last) {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.kctx || (this.kctx = new A()); if (c.state === 'suspended') c.resume(); const t = c.currentTime, g = c.createGain();
      g.gain.setValueAtTime(last ? 0.7 : 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + (last ? 0.5 : 0.28)); g.connect(c.destination);
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(last ? 150 : 110, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.22); o.connect(g); o.start(t); o.stop(t + 0.5);
      const n = c.createBuffer(1, c.sampleRate * 0.25, c.sampleRate), ch = n.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3);
      const ns = c.createBufferSource(), ng = c.createGain(); ng.gain.value = last ? 0.5 : 0.28; ns.buffer = n; ns.connect(ng); ng.connect(c.destination); ns.start(t);
    } catch {}
  }
  doorTick(dt) {
    const D = this.door; if (!D) { this.hidePrompt(); return; }
    D.cool = Math.max(0, D.cool - dt);
    if (D.shake > 0) { D.shake = Math.max(0, D.shake - dt); D.pivot.rotation.y = Math.sin(D.shake * 70) * D.shake * 0.28 * (D.hp <= 0 ? 0 : 1); }
    if (D.hp <= 0 && D.swing < 1) { D.t += dt; D.swing = Math.min(1, D.t / 0.45); const k = 1 - Math.pow(1 - D.swing, 3); D.pivot.rotation.y = 1.75 * k; D.root.position.y = D.y - Math.sin(D.swing * Math.PI) * 0.0; }
    if (this.doorNear()) this.showPrompt(); else this.hidePrompt();
  }
  showPrompt() {
    if (!this.hud) return; let b = this.kickBtn;
    if (!b) { b = this.kickBtn = document.createElement('button'); b.className = 'gkick'; b.textContent = 'Locked · kick the door in (' + this.a.input.geoLabels().secondary + ')';
      Object.assign(b.style, { position: 'fixed', left: '50%', bottom: 'calc(150px + env(safe-area-inset-bottom))', transform: 'translateX(-50%)', minHeight: '44px', padding: '0 20px', borderRadius: '22px', border: '1px solid rgba(255,255,255,.35)', background: 'rgba(20,20,20,.62)', color: '#fff', font: '600 15px system-ui,sans-serif', backdropFilter: 'blur(14px)', webkitBackdropFilter: 'blur(14px)', zIndex: 30, touchAction: 'manipulation' });
      b.onclick = () => this.kick(); (document.getElementById('ui') || document.body).appendChild(b); }
    b.style.display = '';
  }
  hidePrompt() { if (this.kickBtn) this.kickBtn.style.display = 'none'; }

  storeTick() {
    if(this.home || this.god || this.tour.mode)return;
    const {x,z}=this.walker;
    if(this.storeActive){
      const near=Math.hypot(x-this.store.cx,z-this.store.cz), inside=this.inStore(.8), open=isShopOpen(this.store,this.a.env.p.time), next=!this.driving && near<23 && !inside && this.nearestStore(x,z,near-2.5,true);
      if(!this.driving && near<23 && !next && (open||inside)){this.updateShopShutters();return;}
      this.deactivateStore();
    }
    if(this.driving){this.updateShopShutters();return;}
    // Old saves can spawn inside a building at night. Restore that interior for
    // an exit only, rather than trapping the saved player in an opaque footprint.
    const saved=this.nearestStore(x,z,19), record=saved&&!isShopOpen(saved,this.a.env.p.time)&&this.bi.inside(x,z);
    const resume=!!(record&&record.id===saved.id);
    const shop=resume?saved:this.nearestStore(x,z,19,true);
    if(shop){this.store=shop;this.activateStore(resume);}
    this.updateShopShutters();
  }
  panel(){
    const c=this.car,w=this.walker,dx=w.x-c.x,dz=w.z-c.z;
    if(this.driving||this.home||!c.root.visible||Math.hypot(dx,dz,w.y-c.y)>4)return this.say('Stand beside the door or boot');
    const i=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw)<-1.35?2:dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw)<0?0:1;
    this.closeDoor=0;
    if(i===2&&this.life.cargo){const m=c.mesh.userData.model;if(m.trunk.target){m.trunk.target=0;this.say('Boot closed');return;}return this.life.cargo.open();}
    this.say((i===2?'Boot':'Door')+(c.mesh.userData.model.togglePanel(i)?' open':' closed'));
  }
  interact() {
    if(this.startupPending)return {ok:false,msg:"Preparing the scene"};
    if (this.ko.down) return { ok: this.ko.wake(), msg: 'Coming round' };
    if (this.skate.active) return this.skate.stop();
    if (this.indoors.stations.on) return { ok: this.indoors.stations.skip(), msg: 'Released' };
    if(this.play.panel)return {ok:false,msg:'Close the menu to interact'};
    if (this.tour.mode) { if (this.tour.aloft) { this.say('Land first', 1800); return { ok: false, msg: 'Land first' }; } if (this.tour.item && Math.abs(this.tour.speed) > 4) { this.say('Slow down to get off', 1800); return { ok: false, msg: 'Slow down to get off' }; } this.tour.stop(); return {ok:true,msg:'On foot'}; }
    if(this.home){if(this.shell.tv.seated){this.shell.tv.stand();return {ok:true,msg:'Standing'};} this.street();return {ok:true,msg:"Back on the street"};}
    if (this.god) { this.dropFromGod(); return { ok: true, msg: 'Dropping in' }; }
    if(this.launch.root.visible){ const c=this.launch.c,land=this.venues.ashore(this.walker.x,this.walker.z,c); if(land){ this.launch.toggle(this.walker); Object.assign(this.walker,land); this.a.cam.dist=5; return {ok:true,msg:'Ashore'}; } }
    if(!this.driving && !this.launch.root.visible){ const o=this.venues.reach(this.walker.x,this.walker.z); if(o && !(this.car.root.visible && Math.hypot(this.walker.x-this.car.x,this.walker.z-this.car.z)<2.6)){ if(o.c.kind==='boat'){ this.brawl.holster(); this.launch.take(this,o); const m=o.c.name+' · '+o.c.note+' · F to leave'; this.say(m,5000); return {ok:true,msg:m}; } if(this.tour.board(o))return {ok:true,msg:o.c.name}; } }
    if(!this.driving && (this.walker.swimming || this.launch.root.visible)){
      this.launch.toggle(this.walker);this.brawl.holster();
      this.a.cam.dist=this.launch.root.visible?10:5;
      return {ok:true,msg:this.launch.root.visible?'Speedboat · steer as usual · F to swim':'Swimming'};
    }
    if(this.boarding?.enter&&this.driving&&Math.abs(this.car.speed)>MOVING_EXIT_SPEED)finishDoor(this);
    if(this.boarding)return {ok:false,msg:'Wait for the door'};
    if(this.law?.theft.holds())return this.law.theft.use();
    if(this.driving&&(Math.abs(this.car.speed)>MOVING_EXIT_SPEED||this.car.air)){
      if(!beginMovingExit(this))return {ok:false,msg:'Both doors are blocked'};
      return {ok:true,msg:'Getting out'};
    }
    if(this.driving&&this.life.rides.on){this.life.rides.end(false);return {ok:true,msg:'Out of the taxi'};}
    if(this.driving){
      if(!board(this,false))return {ok:false,msg:'Both doors are blocked'};
      this.driving=false;
      return {ok:true,msg:'Out of the car'};
    }
    const waiting=this.life.work.car();   // the car that comes with a job, when you stand closer to it than to your own
    if(!(waiting&&this.law) && this.car.root.visible && Math.hypot(this.walker.x-this.car.x,this.walker.z-this.car.z)<5){
      if(!board(this,true))return {ok:false,msg:'Both doors are blocked'};
      this.abandonedCar=false; this.driving = true; this.brawl.holster(); this.a.cam.dist = Math.min(8, Math.max(this.a.cam.dist, 6.4)); return { ok: true, msg: 'In the car · W throttle, S brake, A D steer, Space handbrake, F to get out' }; }
    if (!this.driving && this.law) { const t = this.law.theft.find(); if (t && !nearestCar(this.sim.actors.values(), this.walker.x, this.walker.z, 2.2)) { const j = this.law.theft.use(); if (j) return j; } }
    if (this.kick()) return { ok: true, msg: 'Kick' };
    if (!this.driving && (waiting || !(this.region && Math.hypot(this.walker.x - this.car.x, this.walker.z - this.car.z) < 5)) && this.law) { const j = this.law.carjack(); if (j) { this.say(j.msg, 3500); return j; } }
    if (this.storeActive) return this.a.core.exec({ cmd: 'interact.use' });
    return { ok: false, msg: 'Nothing to use here. Walk up to your car (F) or a shop door.' };
  }

  // ---------- persistence ----------
  saveEntry() {
    if (!this.active || !this.ready) return null;
    const ll = this.tour.mode === 'plane' && !this.tour.item?.ground ? this.latLon(this.tour.startPoint.x,this.tour.startPoint.z) : this.home ? this.latLon(this.home.returnTo.x,this.home.returnTo.z) : this.latLon(), actors = {}; if (this.regionKey) actors[this.regionKey] = this.sim.serialize(); const prev = Storage.load(); if (prev && prev.actors) for (const k of Object.keys(prev.actors)) if (!actors[k]) actors[k] = prev.actors[k];
    return Storage.entry({ v: 1, upstairs:!!this.home && !this.home.lobby && !this.home.small, region: this.regionKey, lat: ll.lat, lon: ll.lon, yaw: this.walker.yaw, time: this.a.env.p.time, windowNight:this.windowNight?.seed??0, car: (P => P ? { x: P.x, z: P.z, y: P.y, yaw: P.yaw, hue: P.hue, cls: P.cls, cargoId:validCargoId(P.cargoId)?P.cargoId:null, col: P.col, style: P.style, driving: false } : { x: this.car.x, z: this.car.z, y:this.car.y, yaw: this.car.yaw, hue: this.car.hue, cls: this.car.clsId, cargoId:validCargoId(this.car.cargoId)?this.car.cargoId:null, col: this.car.bodyMat.color.getHex(), style: this.car.style, driving: this.driving,...(chapterHere(this)?{visible:!!this.car.root.visible}:{}) })(this.life.rides.prev), actors, edits: this.edits, broken:this.broken, storeStates: this.storeActive ? {...this.storeStates,[this.store.id]:this.a.entities.get('geo.store').state} : this.storeStates });
  }

  save() {
    if(this.a.online)return true;
    if (!this.active || !this.ready || this.startupPending || this.loading) return false;
    const dispatch = this.play.save();
    const d = this.saveEntry();
    return !!d && Storage.save(d.value) && dispatch;
  }
  manualSave() {
    if (this.a.online || !this.active || !this.ready || this.loading || this.mode !== 'play' || this.god || this.profile || gameProfile()?.mode === 'online')
      return { ok: false, msg: 'Local game saving is only available while playing Story or Roam.' };
    try {
      const rows = [this.play.saveEntry(), this.life.saveEntry(), this.saveEntry()];
      if (rows.some(r => !r || !r.value)) return { ok: false, msg: 'Game progress is not ready. Try again in a moment.' };
      const g = this.a.save;
      // The default Core GameSave supplies phone state in the local game.
      // Never commit the state of another Core project, imported slot, or
      // exported player as a side effect of saving MZANZI.
      if (g?.dirty && g.name === 'default' && g.k === 'n0.save.default')
        rows.push({ key: g.k, value: g.d, write: () => g.commit(), retry: () => { g.dirty = true; } });
      return writeCheckpoint(rows, localStorage);
    } catch {
      return { ok: false, msg: 'Game could not be saved. Previous progress was kept. Try again.' };
    }
  }

  // ---------- HUD ----------
  buildHud() {
    if (this.hud) return; const h = document.createElement('div'); h.id = 'geohud'; h.className = 'glass'; h.dataset.mode = 'play';
    const places = (this.provider.national && this.provider.national.places || []).filter(p => p.k === 'city').slice(0, 24).map(p => `<option value="${p.lat},${p.lon}">${p.n}</option>`).join('');
    h.innerHTML = `<div class="gtop"><div class="gwho"><div class="gl" id="gloc"></div><div class="gs" id="gstat"></div></div><div class="gseg" role="tablist" aria-label="Mode"><button data-m="play" role="tab">Play</button><button data-m="edit" role="tab" title="Edit tools (Tab)">Edit</button></div></div>
<div class="gb"><button id="gmap" title="Map (M)">Map</button><button id="gcar" title="Go to your car, or put it back on the road (R)">Car</button><button id="guse">Use</button><button id="ghit">Punch</button><button id="gmore" aria-expanded="false">More</button></div>
<div class="gb" id="gextras"><button id="gbike">Bike K</button><button id="gplane">Fly Y</button><button id="gsea">Swim</button><button id="ghome" title="16 on Bree penthouse">Home</button><button id="gramp" title="Place a stunt ramp in front of you (T)">Ramp</button><button id="ggun" title="Spawn a gun in front of you (B)">Gun</button><button id="ghike">Hike</button><button id="gexit" title="Back to the island">Island</button><button id="gaim">Aim</button><button id="greload">Reload</button><button id="gfists">Fists</button></div>
<div class="ged" id="gedit">
 <div class="gr"><button id="ggod" class="pri" title="Fly over the whole country (G)">God view</button><button id="gdrop" class="gdo" title="Stand here (Enter)">Drop here</button></div>
 <label class="gr"><span>Time</span><input type="range" id="gtime" min="0" max="24" step="0.05" aria-label="Time of day"><button id="gday" title="Let the day run">Cycle</button></label>
 <label class="gr"><span>Go to</span><select id="gplace" aria-label="Go to a city"><option value="">City…</option>${places}</select></label>
 <div class="gr gx"><select id="gprop" aria-label="Prop">${Object.keys(ASSETS).map(k => `<option>${k}</option>`).join('')}</select><button id="gput">Place ahead</button></div>
 <div class="gr gx"><button id="groad" title="Close or reopen the nearest road">Close road</button><button id="gslow" title="Lower the nearest road's speed limit">Slow road</button><button id="gcrowd">Add crowd</button></div>
 <div class="gr gx"><button id="gpanel">Door / boot</button><button id="gspawn">Car here</button><button id="gboost" aria-pressed="false">Boost ×1</button><button id="gundo">Undo</button></div>
</div>
<div class="gh2" id="ghint"></div><div class="ga">© OpenStreetMap contributors, Overture Maps Foundation · terrain: AWS Terrain Tiles</div>`;
    this.reticle = document.createElement('div');
    this.reticle.hidden = true;
    this.reticle.style.cssText = 'pointer-events:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:140px;height:140px;z-index:3';
    document.getElementById('ui').appendChild(this.reticle);
    h.insertAdjacentHTML('afterbegin', `<style>
      @media (pointer:fine) and (min-width:760px) {
        #ui[data-workspace][data-geo] #geohud[data-mode=play] {
          left:76px;bottom:58px;padding:12px 16px;width:356px!important;
          background:linear-gradient(110deg,rgba(10,21,25,.9),rgba(14,29,36,.71));
          border:1px solid #ffffff29;border-left:3px solid #ffad62;border-radius:5px 14px 14px 5px;
        }
        #geohud[data-mode=play] .gl {font-size:16px;color:#fff5e5}
        #geohud[data-mode=play] .gs {color:#c6dfe3;line-height:1.65}
        #geohud[data-mode=play] .gb button {font-size:12px;min-height:30px!important;border-radius:6px}
        #geohud[data-mode=play] .gseg button {min-width:42px;min-height:27px;padding:0 9px;font-size:12px}
        #geohud[data-mode=play] .ga {font-size:10px}
      }
    </style>`);
    document.getElementById('ui').appendChild(h); this.hud = h;

    for (const row of h.querySelectorAll('.gb')) {
      row.style.display = 'grid';
      row.style.gridTemplateColumns = 'repeat(5,minmax(0,1fr))';
      for (const button of row.children) Object.assign(button.style,{minWidth:'0',padding:'0 1px',minHeight:'44px'});
    }
    h.style.width = 'min(390px,calc(100vw - 24px))';
    const $ = q => h.querySelector(q), core = this.a.core, ex = c => { const r = core.exec(c); this.say(r.msg || (r.ok ? 'Done' : 'Could not do that'), 3000); return r; };
    const extras = $('#gextras'), more = $('#gmore'), hit = $('#ghit');
    extras.style.display = 'none';
    more.onclick = () => {
      const open = extras.style.display === 'none';
      extras.style.display = open ? 'grid' : 'none';
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? 'Less' : 'More';
    };
    $('#gbike').onclick = () => this.tour.start('bike');
    $('#gplane').onclick = () => this.tour.start('plane');
    $('#gsea').onclick = () => { more.click(); this.seaTrip(); };
    $('#guse').onclick = () => { if (this.ready) this.say(this.interact().msg, 1800); };
    $('#ghike').onclick = () => {
      this.play.cancel();
      if (this.summit.active) {
        this.tour.stop();
        this.brawl.holster();
        this.driving = false;
        if (this.launch.root.visible) this.launch.toggle(this.walker);
        this.street();
        if (this.storeActive) this.deactivateStore();
        this.summit.gotoStation('trailhead');
        const q = this.summit.trail.at(0);
        Object.assign(this.walker,{swim:0,swimming:false,vy:0,yaw:q.yaw});
        Object.assign(this.a.cam,{yaw:q.yaw+Math.PI,pitch:.14,dist:5});
        this.say('Platteklip Gorge · follow the marked trail');
      } else if (this.ranger.cityHike) this.ranger.reset(this.regionKey);
      else ex({cmd:'world.peak.plan'});
      if (extras.style.display !== 'none') more.click();
    };
    $('#gaim').onclick = () => { this.brawl.aiming = !this.brawl.aiming; };
    $('#greload').onclick = () => this.brawl.arsenal.reload();
    $('#gfists').onclick = () => this.brawl.equip('fists');
    hit.onpointerdown = e => {
      if (!this.brawl.canAttack() || e.button !== 0) return;
      hit.setPointerCapture(e.pointerId);
      this.brawl.held = true;
      this.brawl.trigger();
    };
    hit.onlostpointercapture = () => { this.brawl.held = false; };
    hit.onclick = e => { if (!e.detail && this.brawl.canAttack()) this.brawl.trigger(); };
    $('#gmap').onclick = () => this.a.map && this.a.map.toggle(); $('#gexit').onclick = () => this.close(); $('#gramp').onclick = () => { if (this.ready) this.spawnItem('ramp', this.driving ? 12 : 8); }; $('#ggun').onclick = () => { if (this.ready && !this.driving) this.brawl.spawnGun(); };
    $('#ghome').onclick=()=>{
      if(!this.ready) return;
      if(this.home) this.street();
      else ex({cmd:'world.goto',place:'16 on Bree'});
    };
    $('#gcar').onclick = () => {
      this.play.cancel();
      this.tour.stop();
      if (this.launch.root.visible) this.launch.toggle(this.walker);
      this.walker.swimming = false;
      this.street(); if (this.driving) this.recoverCar(); else if (this.region || this.car.root.visible) { this.walker.x = this.car.x + 3; this.walker.z = this.car.z + 3; this.walker.y = this.groundAt(this.walker.x, this.walker.z); } };
    h.querySelectorAll('.gseg button').forEach(b => b.onclick = () => { if (b.dataset.m !== this.mode) this.swapMode(); });
    $('#ggod').onclick = () => this.god ? this.exitGod() : this.enterGod(); $('#gdrop').onclick = () => this.dropFromGod();
    $('#gtime').oninput = e => { this.a.env.set({ time: +e.target.value }); this.nightfall({scrub:true}); };
    $('#gday').onclick = e => { this.dayRate = this.dayRate ? 0 : MZ_EDIT_DAY_RATE; e.target.setAttribute('aria-pressed', !!this.dayRate); this.say(this.dayRate ? 'Day cycle on' : 'Time held', 2000); };
    $('#gplace').onchange = e => { const v = e.target.value; if (!v) return; const [lat, lon] = v.split(',').map(Number); this.exitGod(); this.travel.go(lat, lon, () => ex({ cmd: 'world.goto', lat, lon })); e.target.value = ''; };
    $('#gput').onclick = () => { const w = this.walker, f = this.driving ? this.car : w, x = f.x + Math.sin(f.yaw) * 4, z = f.z + Math.cos(f.yaw) * 4; ex({ cmd: 'world.assets.place', type: $('#gprop').value, x, z, yaw: f.yaw }); };
    $('#groad').onclick = () => { const r = this.graph.nearest(this.walker.x, this.walker.z, 40); if (!r) return this.say('No mapped street within 40 m. Road tools work in the detailed regions.', 3500); const id = r.edge.way; ex({ cmd: 'world.road.edit', id, patch: { closed: !this.graph.closed.has(id) } }); };
    $('#gslow').onclick = () => { const r = this.graph.nearest(this.walker.x, this.walker.z, 40); if (!r) return this.say('No mapped street within 40 m. Road tools work in the detailed regions.', 3500); ex({ cmd: 'world.road.edit', id: r.edge.way, patch: { speed: 8 } }); };
    $('#gcrowd').onclick = () => ex({ cmd: 'world.building.populate', x: this.walker.x + Math.sin(this.walker.yaw) * 6, z: this.walker.z + Math.cos(this.walker.yaw) * 6, count: 8 });
    $('#gpanel').onclick=()=>this.panel();
    $('#gspawn').onclick = () => { finishDoor(this); const f = this.walker; this.driving = false; this.car.x = f.x + Math.cos(f.yaw) * 3.2; this.car.z = f.z - Math.sin(f.yaw) * 3.2; this.car.yaw = f.yaw; this.car.speed = 0; this.car.y = this.groundAt(this.car.x, this.car.z); this.car.root.visible = true; this.say('Car placed beside you · F to get in', 3000); };
    $('#gboost').onclick = e => { this.boost = this.boost === 1 ? 3 : this.boost === 3 ? 8 : 1; e.target.textContent = 'Boost ×' + this.boost; e.target.setAttribute('aria-pressed', this.boost > 1); };
    $('#gundo').onclick = () => { this.a.undo(); };
    // the confirm prompt and the keys that belong to the world
    const pr = document.createElement('div'); pr.id = 'gprompt'; pr.className = 'glass'; pr.hidden = true; pr.setAttribute('role', 'alertdialog');
    pr.innerHTML = '<b id="gpt"></b><span id="gpb"></span><div class="gr"><button id="gpy" class="pri"></button><button id="gpn">Stay</button></div>'; document.getElementById('ui').appendChild(pr); this.promptEl = pr;
    pr.querySelector('#gpy').onclick = () => this.answerPrompt(true); pr.querySelector('#gpn').onclick = () => this.answerPrompt(false);
    addEventListener('keydown', e => {
      if(this.active&&this.startupPending){e.preventDefault();e.stopImmediatePropagation();return;} if (!this.active || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return; const k = e.key.toLowerCase();
      if (this.prompting && e === this.askEv) return;       // the very key press that opened the prompt must not also answer it
      if (this.prompting) { if (k === 'e' || k === 'enter') { e.preventDefault(); e.stopImmediatePropagation(); this.answerPrompt(true); } else if (k === 'escape' || k === 'n') { e.preventDefault(); e.stopImmediatePropagation(); this.answerPrompt(false); } return; }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.skate.active && ['z','c','k','y','v'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (k === 'g' && this.mode === 'play' && this.home?.visit) { e.preventDefault(); e.stopImmediatePropagation(); this.indoors.house.toggle(); return; }
      if (k === 'z' && this.mode === 'play' && !this.ui_blocked) { if (this.hug.toggle()) { e.preventDefault(); return; } }
      if (k === 't' && this.mode === 'play' && this.eyes.can) { e.preventDefault(); e.stopImmediatePropagation(); this.eyes.toggle(); return; }
      if (k === 'c' && this.duckable()) { e.preventDefault(); if (!e.repeat) this.duck(); }
      if ((k === 'k' || k === 'y') && this.mode === 'play' && !this.a.ui.modalOpen()) {
        e.preventDefault(); e.stopImmediatePropagation();
        this.tour.start(k === 'k' ? 'bike' : 'plane');
      }
      else if (k === 'g' && this.mode === 'edit') { e.preventDefault(); this.god ? this.exitGod() : this.enterGod(); }
      else if ((k === '.' || k === ',') && this.mode === 'play' && !this.a.ui.modalOpen() && this.radio.has()) { e.preventDefault(); e.stopImmediatePropagation(); { const d = k === '.' ? 1 : -1; this.shell.liveTune(d); } }
      else if (k === 'v' && this.mode === 'play' && !this.prompting) { e.preventDefault(); this.cycleClass(); }
      else if (k === 'enter' && this.god) { e.preventDefault(); this.dropFromGod(); }
    }, true);
    this.paintHud();
  }
  say(t, ms = 5000) { this.msg = t; this.a.ui && this.a.ui.say(t, ms); }

  // ---------- Play is the game. Edit adds the tools. Tab swaps, with a confirm on the way in. ----------
  async seaTrip() {
    if (!this.ready || this.god) return;
    this.brawl.holster();
    this.ready = false;
    this.driving = false;
    try {
      const lat = -33.911, lon = 18.381;
      await this.setFrame(lat,lon,'capetown');
      if (!this.active) return;
      const p = this.frame.toLocal(lat,lon);
      // Park on land even when the requested swim spot is outside street range.
      const road = this.graph.nearest(p.x,p.z,1500,true);
      if (road) Object.assign(this.car,{x:road.x,z:road.z,y:this.groundAt(road.x,road.z),speed:0,lat:0});
      if (this.heightAt(p.x,p.z) > -1) return this.say('Walk into deep water to swim');
      Object.assign(this.walker,p,{swimming:true,swim:1,y:this.ocean.heightAt(p.x,p.z)-.95,yaw:Math.PI/2});
      Object.assign(this.a.cam,{yaw:-Math.PI/2,dist:6,pitch:.13});
      this.say('Sea Point · Shift to swim faster · F for a speedboat');
    } finally { this.ready = this.active; }
  }
  setMode(m, quiet) {
    if(this.a.online&&m!=='play')return;
    if (m === 'edit') { this.skate.stop(true); this.shell.computer.close(false); this.shell.tv.stand(); this.play.close(); this.play.cancel(); this.tour.stop(); }
    this.mode = m; if (m === 'play') { this.exitGod(); this.boost = 1; }
    this.paintHud(); if (!quiet) this.say(m === 'edit' ? 'Edit mode · G for god view · Tab to go back to Play' : 'Play mode', 3500);
  }
  swapMode() {
    if(this.a.online)return {ok:false,msg:'Edit is unavailable in the private online preview'};
    if (!this.active) return { ok: false, msg: 'The world is not open' };
    if (this.prompting) return this.answerPrompt(true);
    if (this.mode === 'edit') { this.setMode('play'); return { ok: true, msg: 'Play mode' }; }
    this.ask('Switch to Edit?', 'Adds god view of the whole country, time of day, props, road tools and crowds.', 'Edit', () => this.setMode('edit'));
    return { ok: true, msg: 'Press Enter to confirm, Esc to stay' };
  }
  ask(title, body, yes, run) {
    const p = this.promptEl; p.querySelector('#gpt').textContent = title; p.querySelector('#gpb').textContent = body; p.querySelector('#gpy').textContent = yes; p.hidden = false; this.prompting = run; this.askEv = window.event || null; p.querySelector('#gpy').focus({ preventScroll: true });
  }
  answerPrompt(yes) { const run = this.prompting; this.closePrompt(); if (yes && run) run(); return { ok: true, msg: yes ? 'Confirmed' : 'Cancelled' }; }
  /* C, or cancel on a controller: down, up, or a slide out of a run */
  duckable() { const w = this.walker; return !this.skate.active && this.mode === 'play' && !this.god && !this.driving && !this.tour.mode && !this.launch.root.visible && !w.swimming && !w.c && !this.sitting.on && !this.shell.tv.seated && !this.ui_blocked && !this.play.panel && !this.a.ui.modalOpen(); }
  duck() { const r = this.duckable() && this.walker.crouch(); if (!r) return false; this.a.fx?.play?.(r === 'slide' ? 'whoosh' : 'step', r === 'slide' ? .7 : .3); this.a.hap?.(); if (!this.ducked && r === 'low') { this.ducked = true; this.say('Low and quiet. Go over the edge of a roof like this to hang from it', 4500); } return r; }
  closePrompt() { this.prompting = null; if (this.promptEl) this.promptEl.hidden = true; const c = document.getElementById('c') || document.querySelector('canvas'); if (c && c.focus) try { c.focus({ preventScroll: true }); } catch (_) {} }
  paintHud() {
    const h = this.hud; if (!h) return; h.dataset.mode = this.mode; if (this.god) h.dataset.god = '1'; else delete h.dataset.god;
    h.querySelectorAll('.gseg button').forEach(b => { const on = b.dataset.m === this.mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const g = h.querySelector('#ggod'); if (g) g.textContent = this.god ? 'Leave god view' : 'God view';
    const t = h.querySelector('#gtime'); if (t) t.value = this.a.env.p.time;
  }

  // ---------- God view: fly over the whole country. Streaming pauses when you are too high to see ground detail. ----------
  enterGod() {
    if(this.a.online)return;
    this.tour.stop();
    this.street();
    if (this.god || !this.active || !this.ready) return; const f = this.driving ? this.car : this.walker, c = this.a.cam;
    this.god = { x: f.x, z: f.z, yaw: 0, speed: 0, dist: 1200, high: false }; this.godSaved = { dist: c.dist, pitch: c.pitch }; c.dist = 1200; c.pitch = 0.95; c.yaw = 0;
    this.buildCountry(); this.paintHud(); this.say('God view · WASD fly, Shift faster, Space up, C down, wheel zoom, Enter drops you in', 6000);
  }
  exitGod(quiet) {
    if (!this.god) return; const c = this.a.cam; if (this.godSaved) { c.dist = Math.min(this.godSaved.dist, 14); c.pitch = this.godSaved.pitch; } this.god = null; this.detail(true); if (this.country) this.country.visible = false;
    const cam = this.a.camera; cam.far = 140000; cam.near = 0.4; cam.updateProjectionMatrix(); this.paintHud(); if (!quiet) this.say('Back on the ground', 2500);
  }
  flyGod(dt, inp, mvx, mvz) {
    const g = this.god, c = this.a.cam, k = this.a.input.keys, spd = Math.max(60, c.dist * 0.9) * (inp.run ? 4 : 1);
    g.x += mvx * spd * dt; g.z += mvz * spd * dt;
    if (k.has(' ')) c.dist *= 1 + 1.6 * dt * (inp.run ? 3 : 1); if (k.has('c')) c.dist /= 1 + 1.6 * dt * (inp.run ? 3 : 1);
    c.dist = clamp(c.dist, 40, 4.2e6); g.dist = c.dist; const wasHigh = g.high; g.high = c.dist > 45000;
    if (g.high !== wasHigh) { this.detail(!g.high); if (this.country) this.country.visible = g.high; }
    this.placeMarker();
  }
  godCam() { const cam = this.a.camera, d = this.a.cam.dist, far = Math.max(140000, d * 70), near = clamp(d / 1500, 0.4, 3000); if (Math.abs(cam.far - far) > far * 0.05 || Math.abs(cam.near - near) > near * 0.05) { cam.far = far; cam.near = near; cam.updateProjectionMatrix(); } }
  detail(on) { this.horizon?.show(on); for (const t of this.tiles.values()) if (t.group) t.group.visible = on; this.wilds.group.visible = on; if (this.far) this.far.visible = on; this.sim.group.visible = on; this.sea.visible = on; this.ocean.mesh.visible = on; this.car.root.visible = on && (this.region || this.car.root.visible || true); }
  dropFromGod() {
    const g = this.god; if (!g) return; const ll = this.frame.toLatLon(g.x, g.z);
    if (ll.lat < -35.2 || ll.lat > -21.9 || ll.lon < 16.3 || ll.lon > 33.1) return this.say('That is outside South Africa. Move over land first.', 3000);
    this.exitGod(true); this.life.rides.cancel(); this.driving = false; this.ready = false; this.setFrame(ll.lat, ll.lon).then(() => { this.ready = true; this.a.ui.brand(); this.say('Dropped in · ' + this.placeName(ll.lat, ll.lon), 3500); });
  }
  /* the country as one relief mesh in the current frame, textured with the map's hillshade; only drawn when you are very high */
  async buildCountry() {
    const m = this.a.map; if (!m) return; await m.load(); if (!this.active || (this.country && this.countryFrame === this.frame)) return this.placeCountry();
    this.disposeCountry(); const b = m.b, N = 128, pos = [], uv = [], idx = [], f = this.frame;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const lon = b.w + (b.e - b.w) * i / N, lat = b.n - (b.n - b.s) * j / N, p = f.toLocal(lat, lon), h = this.provider.demAt(lat, lon); pos.push(p.x, h > 1 ? h * 6 : -60, p.z); uv.push(i / N, 1 - j / N); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const tex = new THREE.CanvasTexture(m.relief); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: false })); mesh.frustumCulled = false;
    const grp = new THREE.Group(); grp.add(mesh); grp.name = 'country';
    const lab = (txt, size) => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = `600 ${size}px ui-sans-serif,system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(txt, 128, 32); x.fillStyle = '#ede8df'; x.fillText(txt, 128, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, fog: false })); sp.scale.set(0.2, 0.05, 1); sp.renderOrder = 10; return sp; };
    for (const p of (this.provider.national.places || []).filter(q => q.k === 'city').slice(0, 30)) { const q = f.toLocal(p.lat, p.lon), s = lab(p.n, 26); s.position.set(q.x, this.provider.demAt(p.lat, p.lon) * 6 + 4000, q.z); grp.add(s); }
    const mk = document.createElement('canvas'); mk.width = mk.height = 64; const mx = mk.getContext('2d'); mx.strokeStyle = '#ffd9a0'; mx.lineWidth = 6; mx.beginPath(); mx.arc(32, 32, 20, 0, 7); mx.stroke(); mx.fillStyle = '#ffd9a0'; mx.beginPath(); mx.arc(32, 32, 6, 0, 7); mx.fill();
    this.marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(mk), depthTest: false, transparent: true, sizeAttenuation: false, fog: false })); this.marker.scale.set(0.05, 0.05, 1); this.marker.renderOrder = 11; grp.add(this.marker);
    this.country = grp; this.countryMesh = mesh; this.countryFrame = f; this.group.add(grp); this.country.visible = !!(this.god && this.god.high); this.placeCountry();
  }
  placeCountry() { if (this.country) { this.country.position.set(-this.origin.x, 0, -this.origin.z); this.placeMarker(); } }
  placeMarker() { if (this.marker) { const w = this.walker, h = this.heightAt(w.x, w.z); this.marker.position.set(w.x, h * 6 + 6000, w.z); } }
  disposeCountry() { if (!this.country) return; this.group.remove(this.country); this.country.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); this.country = null; this.marker = null; this.countryFrame = null; }

  // ---------- keeping the frame honest across a whole country ----------
  regionAtLL(lat, lon, pad = 0) { const man = this.manifest; return Object.keys(man.regions).find(k => { const [s, w, n, e] = man.regions[k].bbox; return lat >= s - pad && lat <= n + pad && lon >= w - pad && lon <= e + pad; }) || null; }
  placeName(lat, lon) {
    let best = null, bd = 0.2; for (const p of (this.provider.national && this.provider.national.places) || []) { const d = Math.hypot((p.lat - lat), (p.lon - lon) * 0.85); if (d < bd) { bd = d; best = p; } }
    return best ? (bd < 0.03 ? best.n : 'near ' + best.n) : 'South Africa';
  }
  frameCheck() {
    if (this.tour.mode === 'plane' || !this.ready || this.switching || this.storeActive || this.loading || (this.god && this.god.high)) return;
    const f = this.focus(), ll = this.frame.toLatLon(f.x, f.z), cm = this.frame.zone * 6 - 183;
    const want = this.regionAtLL(ll.lat, ll.lon, EDGE);
    let go = false;
    if (want && want !== this.regionKey) go = true;
    else if (!want && this.regionKey && !this.regionAtLL(ll.lat, ll.lon, 0.12)) go = true;                  // far from the detailed region: leave its frame
    else if (!this.regionKey && Math.abs(ll.lon - cm) > 3.3) go = true;                                    // keep UTM distortion small across a country
    const fo = this.far && this.far.userData.anchor; if (!go && fo && Math.hypot(f.x - fo.x, f.z - fo.z) > 40000) this.buildFar();
    if (!go) return;
    this.switching = true; this.ready = false; const car = { ll: this.frame.toLatLon(this.car.x, this.car.z), yaw: this.car.yaw, driving: this.driving, speed: this.car.speed }, here = this.focus() === this.walker || !this.god;
    this.setFrame(ll.lat, ll.lon, want).then(() => {
      this.driving=car.driving;
      if (car.driving) { const q = this.frame.toLocal(car.ll.lat, car.ll.lon); this.car.x = q.x; this.car.z = q.z; this.car.yaw = car.yaw; this.car.speed = car.speed; this.car.y = this.groundAt(q.x, q.z); this.walker.x = q.x; this.walker.z = q.z; this.walker.y = this.car.y; }
      this.ready = true; this.switching = false; this.a.ui.brand(); void here; this.say(this.regionKey ? this.region.name : this.placeName(ll.lat, ll.lon), 4000);
    });
  }
  updateHud() {
    if (!this.hud) return; const ll = this.latLon(), w = this.walker, f = this.focus(), r = this.region ? this.graph.nearest(w.x, w.z, 25) : this.wilds.roadAt(w.x, w.z, 25);
    const kmh = Math.round(Math.abs(this.driving ? this.car.speed : w.speed) * 3.6), S = this.sim.stats, inReg = this.region && this.regionAtLL(ll.lat, ll.lon, 0);
    const where = this.god ? this.frame.toLatLon(f.x, f.z) : ll;
    const armed = this.brawl.weapon !== 'fists', button = id => this.hud.querySelector('#g' + id);
    button('hit').textContent = armed ? 'Fire' : 'Punch';
    button('hit').disabled = !this.brawl.canAttack();
    button('use').textContent = this.driving ? 'Exit' : 'Use';
    button('hike').hidden = this.regionKey !== 'capetown' || !!this.profile;
    button('hike').textContent = this.ranger.cityHike ? 'End' : 'Hike';
    for (const id of ['aim','reload','fists']) button(id).style.display = armed ? '' : 'none';
    button('aim').textContent = this.brawl.aiming ? 'Relax' : 'Aim';
    button('hint').style.display = this.mode === 'play' && !this.god && button('extras').style.display === 'none' ? 'none' : '';
    this.hud.querySelector('#gloc').textContent = (inReg && this.regionKey ? this.region.name : this.placeName(where.lat, where.lon)) + (!this.god && r && r.edge.r.name ? ' · ' + r.edge.r.name : '');
    this.hud.querySelector('#gstat').textContent = this.god ? `${where.lat.toFixed(3)}, ${where.lon.toFixed(3)} · view from ${this.god.dist >= 10000 ? Math.round(this.god.dist / 1000) + ' km' : Math.round(this.god.dist) + ' m'} · ${this.god.high ? 'whole country' : 'streaming ground'}`
      : this.mode === 'play' ? (this.driving ? `${kmh} km/h · ${this.car.terrain || 'Road'}` : this.brawl.hud() + ' · ' + Math.round(w.y) + ' m') : `${ll.lat.toFixed(4)}, ${ll.lon.toFixed(4)} · ${Math.round(w.y)} m · ${kmh} km/h${this.driving ? ' · driving' : ''} · ${inReg ? this.tiles.size + ' tiles · ' + (S.near + S.medium) + ' actors' : 'generated ground'}`;
    const gp=this.a.input.pad.active, L=this.a.input.geoLabels();
    this.hud.querySelector('#ghint').textContent = this.skate.active ? (gp ? 'L stick steer · A/X push · B brake · R stick down/flick up · Y step off' : 'W push · S brake · A/D steer · release Space ollie · J flip · F step off') + ' · ' + this.skate.msg : gp && !this.god ? (this.mode==='edit' ? 'Edit · '+L.mode+' back to Play' : this.driving ? L.fire+' throttle · '+L.guard+' brake · L stick steer · '+L.handbrake+' handbrake · '+L.secondary+' get out · hold '+L.cancel+' back on the road · '+L.mode+' edit' : 'L stick move · R stick look · '+L.jump+' jump and climb · '+L.use+' interact · '+L.secondary+' enter/exit · '+L.wheel+' equipment · '+(this.brawl.weapon==='spray'?L.reload+' colour · '+L.left+' '+L.right+' cap · '+L.cancel+' undo':this.brawl.weapon==='fists'?L.fire+' punch · '+L.guard+' guard':L.fire+' fire · '+L.guard+' aim · '+L.reload+' reload')+' · '+L.mode+' edit') : this.god ? 'WASD fly · Shift faster · Space up · C down · wheel zoom · Enter drops you in · G leaves'
      : this.mode === 'edit' ? 'Edit · G god view · F car · M map · Tab back to Play' : (this.driving ? 'W throttle · S brake · A D steer · Space handbrake · F get out · Tab edit' : this.brawl.hud() + ' · click/J ' + (this.brawl.weapon !== 'fists' ? 'fire · right-drag aim · R reload' : 'punch') + ' · B spawn a gun · 1 fists 2-6 guns · F car · M map · Tab edit');
    const tour = this.tour, boat = this.launch.root.visible;
    if (tour.mode || boat || w.swimming) {
      const ride = tour.mode ? tour : boat ? this.launch : w;
      const label = boat ? this.launch.c.name : tour.item ? tour.item.c.name : w.swimming ? 'Swimming' : tour.mode === 'bike' ? 'Trail bike' : 'Floatplane';
      const action = boat ? 'Swim' : w.swimming ? 'Board' : tour.mode === 'plane' && !tour.landed && !tour.item ? 'Return' : 'Exit';
      button('stat').textContent = label + ' · ' + Math.round(Math.abs(ride.speed)*3.6) + ' km/h · ' + Math.round(w.y) + ' m · ' + L.secondary + ' ' + action;
      button('use').textContent = action;
    }
    const t = this.hud.querySelector('#gtime'); if (t && document.activeElement !== t) t.value = this.a.env.p.time;
  }

  // ---------- commands ----------
  exec(c, core) {
    const bad = (code, msg, path) => ({ ok: false, code, msg, path });
    const num = (v, lo, hi, d) => Number.isFinite(+v) ? clamp(+v, lo, hi) : d;
    if (c.cmd === 'world.vehicle.class') { if (!this.active) return bad('world.inactive', 'Open the world first.'); return this.cycleClass(c.id) ? { ok: true, msg: this.car.cls.name, data: { id: this.car.clsId, mass: this.car.cls.mass, drive: this.car.cls.drive, profile: this.car.cls.profile } } : bad('world.vehicle.class', 'Unknown class. Use sedan, sports, taxi, bakkie, van or truck.'); }
    if (c.cmd === 'world.open') { if (this.loading) return bad('world.busy', 'The world is still loading.'); this.open({ lat: c.lat, lon: c.lon, region: c.region, resume: !!c.resume }).then(() => this.a.ui.brand()); return { ok: true, msg: 'Opening the world. Poll world.region.describe until "ready" is true.', pending: true }; }
    if (c.cmd === 'world.performance.report') return { ok: true, ...this.perf() };
    if (!this.active) return bad('world.closed', 'The world is not open. Run {"cmd":"world.open"} first.');
    if (c.cmd.startsWith('world.summit.')) return this.summit.command(c);
    if (c.cmd.startsWith('world.peak.')) return this.ranger.command(c);
    const find = () => {
      if (Number.isFinite(+c.x) && Number.isFinite(+c.z)) return { x: +c.x, z: +c.z };
      if (Number.isFinite(+c.lat) && Number.isFinite(+c.lon)) { const p = this.frame.toLocal(+c.lat, +c.lon); return { x: p.x, z: p.z }; }
      return { x: this.walker.x, z: this.walker.z };
    };
    switch (c.cmd) {
      case 'world.curbs.inspect': {const p=find();return {ok:true,rails:this.curbGrinds(p.x,p.z,num(c.y,-1000,10000,this.walker.y),num(c.radius,1,20,8))};}
      case 'world.job.start': return this.play.start(c.kind);
      case 'world.job.cancel': this.play.cancel(); return {ok:true};
      case 'world.job.status': {
        const j=this.play.job,r=this.play.record;
        return {ok:true,credits:r.credits,completed:r.completed,active:j?.kind||null,
          remaining:j?j.limit-j.elapsed:0,next:j?{...j.gates[j.gate]}:null};
      }
      case 'world.close': return this.close();
      case 'world.weather': { const C = this.climate ||= new Climate(this); if (c.state != null && !C.set(c.state)) return bad('world.weather', 'state must be auto, ' + Object.keys(SKIES).join(', ') + '.', 'state'); return { ok: true, state: C.forced || C.state, auto: !C.forced, rain: +this.a.weather.rain.toFixed(2), wet: +this.a.weather.wet.toFixed(2), msg: SKYNAME[C.forced || C.state] }; }
      case 'world.mode': { if (c.mode !== 'play' && c.mode !== 'edit') return bad('world.mode', 'mode must be "play" or "edit".', 'mode'); this.setMode(c.mode); return { ok: true, mode: this.mode, msg: this.mode + ' mode' }; }
      case 'world.view.god': {
        if (c.on === false) { this.exitGod(); return { ok: true, msg: 'Back on the ground' }; }
        if (this.mode !== 'edit') return bad('world.mode', 'God view is an Edit tool. Run {"cmd":"world.mode","mode":"edit"} first.', 'mode');
        if (!this.god) this.enterGod(); if (!this.god) return bad('world.busy', 'The world is not ready yet.');
        if (Number.isFinite(+c.lat) && Number.isFinite(+c.lon)) { const p = this.frame.toLocal(+c.lat, +c.lon); this.god.x = p.x; this.god.z = p.z; }
        if (Number.isFinite(+c.height)) { this.a.cam.dist = clamp(+c.height, 40, 4.2e6); this.god.dist = this.a.cam.dist; this.god.high = this.a.cam.dist > 45000; this.detail(!this.god.high); if (this.country) this.country.visible = this.god.high; }
        return { ok: true, msg: 'God view', height: Math.round(this.a.cam.dist), whole: this.god.high };
      }
      case 'world.save': return { ok: this.save(), msg: 'Saved' };
      case 'world.goto': {
        if(!this.ready)return bad('world.busy','Wait for travel to finish.');
        let lat = +c.lat, lon = +c.lon;
        const home=c.place==='16 on Bree';
        if(home){lat=BREE.lat;lon=BREE.lon;}
        else if (c.place) {
          const name = String(c.place).trim().toLowerCase();
          const query = new Map([['jhb','johannesburg'],['joburg','johannesburg'],['cpt','cape town'],['dbn','durban']]).get(name) || name;
          const p = [...(this.provider.national?.places || []), ...(this.provider.destinations || []), ...(this.provider.localities || [])].find(q => q.n.toLowerCase() === query);
          if (!p) return bad('world.place', `No place called "${c.place}". Try a city name such as Cape Town or Johannesburg.`, 'place'); lat = p.lat; lon = p.lon; }
        else if (Number.isFinite(+c.x) && Number.isFinite(+c.z)) { const ll = this.latLon(+c.x, +c.z); lat = ll.lat; lon = ll.lon; }
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -35.2 || lat > -21.9 || lon < 16.3 || lon > 33.1) return bad('world.range', 'Give lat in -35.2..-21.9 and lon in 16.3..33.1 (South Africa), or a place name.', 'lat');
        this.travel.yield(); this.exitGod(true); this.life.rides.cancel(); this.driving = false; this.ready = false; this.setFrame(lat, lon).then(() => { this.ready = true; this.a.ui.brand(); if(home && this.active) return this.upstairs(); this.say(this.region ? this.region.name : this.placeName(lat, lon) + ' · generated ground and national roads'); });
        this.play.destination = this.provider.destinations?.find(p=>p.k==="landmark" && p.lat===lat && p.lon===lon);
        return { ok: true, msg: 'Going to ' + lat.toFixed(4) + ', ' + lon.toFixed(4), detailed: !!Object.keys(this.manifest.regions).find(k => { const [s, w, n, e] = this.manifest.regions[k].bbox; return lat >= s && lat <= n && lon >= w && lon <= e; }), pending: true };
      }
      case 'world.region.describe': return { ok: true, ready: this.ready&&!this.loading, loading: this.loading, region: this.regionKey, name: this.region ? this.region.name : null, detailed: !!this.region, bbox: this.region && this.region.bbox, zone: this.frame.zone, origin: { ...this.origin }, tileSize: this.T,
        tiles: { available: this.tileList.length, loaded: [...this.tiles.values()].filter(t => t.state === 'ready').map(t => t.key), loading: [...this.tiles.values()].filter(t => t.state !== 'ready').length }, counts: this.region && this.region.counts, store: this.store && { id: this.store.id, name: this.store.name, active: this.storeActive },
        player: { ...this.latLon(), x: +this.walker.x.toFixed(1), z: +this.walker.z.toFixed(1), y: +this.walker.y.toFixed(1) }, source: this.region?.source || this.manifest.source, regions: Object.fromEntries(Object.entries(this.manifest.regions).map(([k, r]) => [k, { name: r.name, bbox: r.bbox }])), note: 'Anywhere in South Africa is addressable; only listed regions have street-level data.' };
      case 'world.region.load': {
        if (!this.region) return bad('world.coarse', 'This area has no detailed region.');
        let list = Array.isArray(c.tiles) ? c.tiles.map(t => t[0] + '_' + t[1]) : null;
        if (!list) { const r = num(c.radius, 100, 3000, 1000), f = this.walker; list = this.tileList.filter(t => this.rectDist(t, f.x, f.z) < r).map(t => t.key); }
        list = list.filter(k => this.region.tiles[k]).slice(0, 40); list.forEach(k => this.provider.tile(this.regionKey, k)); return { ok: true, msg: list.length + ' tiles queued', tiles: list };
      }
      case 'world.region.generate': return bad('world.generate.offline', 'Regions are built offline from the OSM extract. Add the bbox to REGIONS in tools/world/import.py, then run: python3 tools/world/import.py --pbf south-africa-latest.osm.pbf --out data/world/za --region <key>', 'bbox');
      case 'world.train.call': { if (!this.ready) return bad('world.busy', 'Wait for travel to finish.'); if (!this.land.on) return bad('world.train.none', 'The country map is not loaded.'); const T = this.trains; if (T.train) return { ok: true, msg: 'A train is already running', cars: T.train.cars.length }; return T.call() ? { ok: true, msg: 'Train on its way', cars: T.train.cars.length, metres: Math.round(T.train.me - T.train.d) } : bad('world.train.none', 'No clear run of railway line near here. Stand within 1.5 km of a line outside the three city regions.'); }
      case 'world.terrain.inspect': { const p=Object.keys(c).some(k=>['x','z','lat','lon'].includes(k))?find():this.focus(); return {ok:true,...terrainReport(this,p.x,p.z)}; }
      case 'world.surface.inspect': { const p = find(), cls = this.surface.nameAt(p.x, p.z); return { ok: true, x: +p.x.toFixed(1), z: +p.z.toFixed(1), surface: cls, loaded: !!this.surface.tileFor(p.x, p.z), vegetationAllowed: this.surface.vegetationOk(p.x, p.z, 0.5), around: Object.fromEntries([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [dx + ',' + dz, this.surface.nameAt(p.x + dx * 4, p.z + dz * 4)])), note: 'Derived from the same road, building and area records as the meshes (2 m cells). Not saved.' }; }
      case 'world.road.inspect': {
        let e, r; if (c.id != null) { for (const list of this.graph.byTile.values()) { e = list.find(q => q.way === +c.id); if (e) break; } if (!e) return bad('world.road.unknown', `Road ${c.id} is not loaded. Go near it first.`, 'id'); r = { edge: e, d: 0 }; }
        else { const p = find(); r = this.graph.nearest(p.x, p.z, num(c.radius, 5, 200, 60)); if (!r) return bad('world.road.none', 'No road within that radius.'); }
        const rr = r.edge.r, info = laneInfo(rr), ed = this.edits.roads[rr.id] || null;
        return { ok: true, road: { id: rr.id, osm: 'way/' + rr.id, class: rr.c, name: rr.name || null, ref: rr.ref || null, ...info, surface: rr.surface || null, bridge: !!(rr.bridge && rr.bridge !== 'no'), tunnel: !!rr.tunnel, width: roadWidth(rr), widthSource: 'inferred from class and lanes', distance: +r.d.toFixed(1), closed: this.graph.closed.has(rr.id), edit: ed, provenance: { source: 'OpenStreetMap', tags: ['highway', 'name', 'oneway', 'lanes', 'maxspeed', 'surface'].filter(k => rr[k] != null) } } };
      }
      case 'world.road.edit': {
        const id = +c.id; if (!Number.isFinite(id)) return bad('world.road.id', 'Pass the OSM way id as "id" (from world.road.inspect).', 'id');
        const patch = c.patch || {}, allowed = ['closed', 'speed', 'name']; for (const k of Object.keys(patch)) if (!allowed.includes(k)) return bad('world.road.patch', `Unknown patch field "${k}". Allowed: ${allowed.join(', ')}.`, 'patch.' + k);
        const next = { ...(this.edits.roads[id] || {}) }; if ('closed' in patch) next.closed = !!patch.closed; if ('speed' in patch) next.speed = num(patch.speed, 2, 45, 12); if ('name' in patch) next.name = String(patch.name).slice(0, 60);
        const before = this.edits.roads[id] ? structuredClone(this.edits.roads[id]) : null; if (c.dryRun) return { ok: true, dryRun: true, before, after: next };
        const apply = v => { if (v && Object.keys(v).length) this.edits.roads[id] = v; else delete this.edits.roads[id]; if (v && v.closed) this.graph.closed.add(id); else this.graph.closed.delete(id); this.rebuildRoads(); };
        apply(next); core.push({ label: 'world.road.edit ' + id, undo: () => apply(before), redo: () => apply(next) }); return { ok: true, msg: 'Road ' + id + ' updated', before, after: next };
      }
      case 'world.building.inspect': {
        let rec; if (c.id != null) rec = this.bi.byId.get(+c.id); else { const p = find(); rec = this.bi.inside(p.x, p.z); if (!rec) { let bd = 40; for (const q of this.bi.near(p.x, p.z, 40)) { const d = Math.hypot((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z); if (d < bd) { bd = d; rec = q; } } } }
        if (!rec) return bad('world.building.none', 'No loaded building there. Go closer, or pass an id.');
        const b = rec.b, t = this.tiles.get(rec.tile);
        const truth = truthOf(b, this.landmarks.has(b.id)); return { ok: true, truth, building: { id: b.id, osm: 'way/' + b.id, kind: b.k, name: b.n || null, levels: b.lv ? +b.lv : null, height: b.h, heightSource: b.hs, heightVerified: b.hs === 'tag' || b.hs === 'levels', tier: truth.tier, tierName: truth.tierName, parts: b.parts ? b.parts.length : 0, roof: b.rs || null, roofSource: b.rs ? 'tag' : 'inferred', footprintArea: Math.round(polyArea(rec.pts)), vertices: rec.pts.length / 2, interactive: !!(this.store && this.store.id === b.id), lod: t ? t.lod : null, tile: rec.tile, provenance: 'footprint from OSM; heights marked "inferred" are guesses, not survey data' } };
      }
      case 'world.building.populate': {
        const p = find(), n = num(c.count, 1, 12, 4); let rec = c.id != null ? this.bi.byId.get(+c.id) : this.bi.inside(p.x, p.z); const cx = rec ? (rec.x0 + rec.x1) / 2 : p.x, cz = rec ? (rec.z0 + rec.z1) / 2 : p.z;
        const r = this.graph.nearest(cx, cz, 120); if (!r) return bad('world.populate.noroad', 'No street near that building to put people on.');
        const edges = [...r.edge.a.edges, ...r.edge.b.edges]; const made = []; const base = Object.keys(this.edits.roads).length + this.sim.actors.size;
        if (c.dryRun) return { ok: true, dryRun: true, would: n, near: { x: +r.x.toFixed(1), z: +r.z.toFixed(1) } };
        for (let i = 0; i < n; i++) { const e = edges[i % edges.length], id = 'edit#' + (base + i) + '#p'; if (this.sim.actors.has(id) || this.sim.actors.size >= BUDGET.actors) break; this.sim.actors.set(id, { id, kind: 'ped', ak: e.a.k, bk: e.b.k, t: (i + 1) / (n + 1), dir: i % 2 ? 1 : -1, speed: 1.2, seed: base * 977 + i, hue: (i * 0.17) % 1, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: e.tile }); made.push(id); }
        core.push({ label: 'world.building.populate', undo: () => made.forEach(id => this.sim.actors.delete(id)), redo: () => {} }); return { ok: true, msg: made.length + ' pedestrians added', ids: made };
      }
      case 'world.assets.place': {
        if (!ASSETS[c.type]) return bad('world.asset.type', `Unknown asset "${c.type}". Choose: ${Object.keys(ASSETS).join(', ')}.`, 'type');
        if (this.edits.assets.length >= BUDGET.edits) return bad('world.asset.limit', 'Asset limit reached (' + BUDGET.edits + ').');
        const p = find(), rec = { id: 'a' + Date.now().toString(36) + this.edits.assets.length, type: c.type, x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: num(c.yaw, -7, 7, 0) };
        if (c.dryRun) return { ok: true, dryRun: true, would: rec };
        this.edits.assets.push(rec); this.drawEdits(); core.push({ label: 'world.assets.place', undo: () => { this.edits.assets = this.edits.assets.filter(a => a.id !== rec.id); this.drawEdits(); }, redo: () => { this.edits.assets.push(rec); this.drawEdits(); } });
        return { ok: true, msg: 'Placed ' + c.type, asset: rec };
      }
      case 'world.simulation.inspect': return { ok: true, ...this.sim.inspect(), time: +this.sim.time.toFixed(1), tiers: { near: 'under 160 m, every frame', medium: 'under 650 m, 4 Hz, interpolated', far: 'frozen, fast-forwarded on return' } };
      default: return bad('world.unknown', 'Unknown world command ' + c.cmd);
    }
  }
  rebuildRoads() { for (const t of this.tiles.values()) { if (t.state !== 'ready') continue; for (const m of t.meshes.filter(m => /^road-/.test(m.userData.kind || ''))) { t.group.remove(m); m.geometry.dispose(); } t.meshes = t.meshes.filter(m => !/^road-/.test(m.userData.kind || ''));
    const T = this.T, H = (x, z) => t.hf.at(clamp(x, 0, T), clamp(z, 0, T)), roads = roadGeometries(t.data, H, this.graph.closed, t.decks = new Decks()); for (const s of new Set((t.data.rails || []).map(r => r.span).filter(Boolean))) surface(s, t.decks);
    t.floors=null;t.roadMeshes=[];t.curbSource=t.curbIndex=null; if (t.stations?.length) roads.apron = aprons(t.stations, H);
    for (const [name, a] of Object.entries(roads)) { const g = toGeometry(a); if (!g) continue; const m = new THREE.Mesh(g, t.mRoad); t.roadMeshes.push(m); m.receiveShadow = true; m.userData.kind = 'road-' + name; if (name === 'minor' && t.lod === 'far') m.visible = false; t.group.add(m); t.meshes.push(m); } } }
  drawEdits() {
    for (const m of this.props.children.slice()) { this.props.remove(m); m.geometry.dispose(); m.material.dispose(); }
    const by = {}; for (const a of this.edits.assets) (by[a.type] ||= []).push(a);
    for (const [type, list] of Object.entries(by)) { const [color, h] = ASSETS[type], geo = type === 'tree' ? treeGeo() : new THREE.BoxGeometry(type === 'bench' ? 1.6 : 0.5, h, type === 'bench' ? 0.5 : 0.5).translate(0, h / 2, 0), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }), list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
      list.forEach((a, i) => { m.setMatrixAt(i, M.compose(p.set(a.x, this.heightAt(a.x, a.z), a.z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.yaw), s)); }); m.castShadow = true; m.userData.edit = true; this.props.add(m); }
    this.props.position.set(-this.origin.x, 0, -this.origin.z);
  }
  perf() {
    const r = this.a.renderer.info, ms = this.provider.stats.ms, tri = r.render.triangles;
    return { frameMs: this.a.tele ? this.a.tele.read().frameMs : null, fps: this.a.fps, calls: r.render.calls, triangles: tri, geometries: r.memory.geometries, textures: r.memory.textures, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      tiles: { loaded: [...this.tiles.values()].filter(t => t.state === 'ready').length, total: this.tiles.size, lod: countBy([...this.tiles.values()].map(t => t.lod)) }, streaming: { fetches: this.provider.stats.fetches, megabytes: +(this.provider.stats.bytes / 1048576).toFixed(2), cancelled: this.provider.stats.cancelled + this.stats.cancelled, avgFetchMs: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : null }, graph: { nodes: this.graph.nodes.size, edges: this.graph.edgeCount }, buildings: [...this.bi.byTile.values()].reduce((n, l) => n + l.length, 0), stats: { ...this.stats }, sim: this.sim.stats, origin: { ...this.origin } };
  }
}
const countBy = a => a.reduce((o, k) => (o[k || '?'] = (o[k || '?'] || 0) + 1, o), {});
/* the wall of a footprint's box that looks most nearly towards `y` */
const squareTo = (o, y) => { const b = Math.PI / 2 - o.a; return b + Math.round((y - b) / (Math.PI / 2)) * (Math.PI / 2); };
const join = (a, b) => b ? { bands: [...(a?.bands || []), ...b.bands], polys: [...(a?.polys || []), ...b.polys] } : a;
function pointIn(x, z, p) { let ins = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i] / 10, zi = p[i + 1] / 10, xj = p[j] / 10, zj = p[j + 1] / 10; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; }
function polyArea(p) { let A = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return Math.abs(A) / 2; }
/* smallest oriented box around a footprint: brute force over edge directions */
/* an L or U shaped building has open ground inside its box: the shop floor goes in the largest upright rectangle that is all building */
export function roomIn(p, o) {
  if (polyArea(p) > .8 * o.w * o.d) return o; const c = Math.cos(o.a), s = Math.sin(o.a), nx = Math.max(4, Math.min(48, Math.round(o.w))), nz = Math.max(4, Math.min(48, Math.round(o.d))), ux = o.w / nx, uz = o.d / nz, H = new Array(nx).fill(0); let best = null;
  for (let j = 0; j < nz; j++) for (let i = 0; i <= nx; i++) { if (i < nx) { const a = (i + .5) * ux - o.w / 2, b = (j + .5) * uz - o.d / 2; H[i] = pointIn((o.x + a * c - b * s) / 10, (o.z + a * s + b * c) / 10, p) ? H[i] + 1 : 0; let h = H[i]; for (let k = i; k >= 0 && (h = Math.min(h, H[k])); k--) { const A = (i - k + 1) * ux * h * uz; if (!best || A > best.A) best = { A, x: ((i + k + 1) / 2) * ux - o.w / 2, z: (j + 1 - h / 2) * uz - o.d / 2, w: (i - k + 1) * ux, d: h * uz }; } } }
  return best ? { ...o, area: best.A, w: best.w, d: best.d, x: o.x + best.x * c - best.z * s, z: o.z + best.x * s + best.z * c } : o;
}
function orientedBox(p) {
  const n = p.length / 2; let best = null;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = Math.atan2(p[j * 2 + 1] - p[i * 2 + 1], p[j * 2] - p[i * 2]), c = Math.cos(a), s = Math.sin(a); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < n; k++) { const u = p[k * 2] * c + p[k * 2 + 1] * s, v = -p[k * 2] * s + p[k * 2 + 1] * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
    const area = (x1 - x0) * (z1 - z0); if (!best || area < best.area) best = { area, w: x1 - x0, d: z1 - z0, a, x: (x0 + x1) / 2 * c - (z0 + z1) / 2 * s, z: (x0 + x1) / 2 * s + (z0 + z1) / 2 * c }; }
  return best;
}
const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
let _tree;
function treeGeo() { if (!_tree) { const t = new THREE.CylinderGeometry(0.15, 0.22, 2.2, 6).translate(0, 1.1, 0), c = new THREE.SphereGeometry(1.7, 8, 6).translate(0, 3.6, 0); _tree = merge2(t, c, [0x6b4f33, 0x4f6e3c]); } return _tree; }
function merge2(a, b, cols) {
  const g = new THREE.BufferGeometry(), na = a.attributes.position.count, nb = b.attributes.position.count, pos = new Float32Array((na + nb) * 3), nor = new Float32Array((na + nb) * 3), col = new Float32Array((na + nb) * 3);
  pos.set(a.attributes.position.array); pos.set(b.attributes.position.array, na * 3); nor.set(a.attributes.normal.array); nor.set(b.attributes.normal.array, na * 3);
  const c1 = new THREE.Color(cols ? cols[0] : 0xffffff), c2 = new THREE.Color(cols ? cols[1] : 0xffffff); for (let i = 0; i < na; i++) col.set([c1.r, c1.g, c1.b], i * 3); for (let i = 0; i < nb; i++) col.set([c2.r, c2.g, c2.b], (na + i) * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (cols) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ia = a.index.array, ib = b.index.array, idx = new Uint32Array(ia.length + ib.length); idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + na; g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
