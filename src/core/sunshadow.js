// The sun's shadow in two levels. A sharp map follows you (about 3 cm a texel, redrawn every frame) and a wide map covers the street (redrawn every other
// frame, less often when the game runs slow). Near you the picture uses only the sharp one, so shadows touch the feet that cast them. Together they cost less
// than one wide map drawn every frame, so shadows never have to be switched off. Both snap to whole texels: edges stay still while you walk.
// The sharp map belongs to a second sun light with no brightness; the shader patch below lets the real sun read it.
import * as THREE from 'three';

export function patchSunShadows(chunks = THREE.ShaderChunk) {
  const src = chunks.lights_fragment_begin; if (src.includes('n0near')) return true;
  const from = src.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), end = src.indexOf('#pragma unroll_loop_end', from), part = src.slice(from, end);
  const shadow = /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap\[ i \][^;]*?\)) : 1\.0;/, call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  if (from < 0 || end < 0 || !shadow.test(part) || !part.includes(call)) { console.warn('sun shadows: this version of three has a different light loop, using one shadow map'); return false; }
  const next = part.replace(shadow, (_, get) => `#if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
		if ( directLight.visible && receiveShadow ) {
			vec3 n0near = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w; vec2 n0edge = abs( n0near.xy - .5 );
			float n0k = dot( directionalLights[ 1 ].color, vec3( 1. ) ) == 0. ? smoothstep( .49, .42, max( n0edge.x, n0edge.y ) ) : 0., n0s = 1.;
			if ( n0k < 1. ) n0s = ${get};
			if ( n0k > 0. ) { DirectionalLightShadow n0d = directionalLightShadows[ 1 ]; n0s = mix( n0s, getShadow( directionalShadowMap[ 1 ], n0d.shadowMapSize, n0d.shadowIntensity, n0d.shadowBias, n0d.shadowRadius, vDirectionalShadowCoord[ 1 ] ), n0k ); }
			directLight.color *= n0s;
		}
		#else
		if ( dot( directLight.color, vec3( 1. ) ) > 0. ) directLight.color *= ( directLight.visible && receiveShadow ) ? ${get} : 1.0;
		#endif`).replace(call, 'if ( dot( directLight.color, vec3( 1. ) ) > 0. ) ' + call);   // no light left means nothing to shade: shadowed pixels get cheaper
  chunks.lights_fragment_begin = src.slice(0, from) + next + src.slice(end); return true;
}

export class SunShadow {
  constructor(sun, scene) {
    this.sun = sun; this.half = 15; this.pace = 2; this.n = 0; this.on = patchSunShadows(); this.dir = new THREE.Vector3(); this.x = new THREE.Vector3(); this.y = new THREE.Vector3(); this.at = new THREE.Vector3();
    const l = this.near = new THREE.DirectionalLight(0x000000, 0); l.name = 'sun-near'; l.castShadow = true; l.visible = this.on; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.00012; l.shadow.normalBias = .035;
    const c = l.shadow.camera; c.left = c.bottom = -this.half; c.right = c.top = this.half; c.near = 20; c.far = 520; if (this.on) scene.add(l, l.target);
  }
  /* keep the light on whole texels of its own map, or every edge crawls as you move */
  place(light, focus, dir, dist) {
    const c = light.shadow.camera, t = (c.right - c.left) / light.shadow.mapSize.x, a = focus.dot(this.x), b = focus.dot(this.y);
    this.at.copy(focus).addScaledVector(this.x, Math.round(a / t) * t - a).addScaledVector(this.y, Math.round(b / t) * t - b);
    light.target.position.copy(this.at); light.position.copy(this.at).addScaledVector(dir, dist);
  }
  update(focus, dir, cam, continuous=false) {
    const { sun, near } = this; this.x.set(0, 1, 0).cross(dir); if (this.x.lengthSq() < 1e-6) this.x.set(1, 0, 0); this.x.normalize(); this.y.copy(dir).cross(this.x);
    // Normal tiny real-time steps need not force the wide atlas outside
    // its existing render pace. A visible jump (or any ordinary explicit
    // edit) still invalidates immediately; both light levels keep their
    // original bounds, filtering, biases and texture resolution.
    const turned = this.dir.distanceToSquared(dir) > (continuous?6.4e-7:1e-9); if (turned) this.dir.copy(dir);
    this.place(sun, focus, dir, 200); if (!this.on) return;
    near.visible = sun.visible; near.castShadow = sun.castShadow;
    const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; this.ahead ||= new THREE.Vector3(); this.ahead.set(focus.x - e[8] / l * 6, focus.y, focus.z - e[10] / l * 6); this.place(near, this.ahead, dir, 200);
    const s = sun.shadow, jump = !this.last || this.last.distanceToSquared(focus) > 36;   /* at speed every frame is a jump of a metre or two: the map reaches far past that */ s.autoUpdate = false; if (turned || jump || ++this.n % this.pace === 0) { s.needsUpdate = true; if(continuous)this.dir.copy(dir); (this.last ||= new THREE.Vector3()).copy(focus); }
  }
  /* k: how much of our own work to save. The wide map is redrawn a little less often, never so seldom that a car runs ahead of its shadow.
     small: the chosen quality asks for a smaller map. How busy the machine is never changes what a shadow looks like. */
  level(k, small = false) { this.pace = [2, 2, 3, 3][k] || 2; const w = small ? 1024 : 2048, s = this.sun.shadow; if (s.mapSize.x !== w) { s.mapSize.set(w, w); s.map?.dispose(); s.map = null; } if (!this.on) s.autoUpdate = true; }
}
