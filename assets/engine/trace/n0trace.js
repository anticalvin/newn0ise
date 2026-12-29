export class Tracer {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        TracerFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_tracer_free(ptr, 0);
    }
    /**
     * Places copies of a mesh: 12 floats each (x axis, y axis, z axis, position). `look`: 4 floats per copy (tint rgb, a number
     * 0..1 that varies patterns) or empty. `vel`: 3 floats per copy, how far it moves while the shutter is open, or empty.
     * @param {number} mesh
     * @param {Float32Array | number[]} m
     * @param {Float32Array | number[]} look
     * @param {Float32Array | number[]} vel
     */
    add_instances(mesh, m, look, vel) {
        const val4 = +mesh;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passArrayF32ToWasm0(m, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(look, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF32ToWasm0(vel, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.tracer_add_instances(this.__wbg_ptr, val4, ptr0, len0, ptr1, len1, ptr2, len2);
    }
    /**
     * Triangles in the mesh's own space, three corners each: `pos` 9 floats, `nrm` 9 or empty, `uv` 6 or empty,
     * `col` 9 or empty (a tint), `tri_mat` one material index per triangle. Returns the mesh number.
     * @param {Float32Array | number[]} pos
     * @param {Float32Array | number[]} nrm
     * @param {Float32Array | number[]} uv
     * @param {Float32Array | number[]} col
     * @param {Uint32Array | number[]} tri_mat
     * @returns {number}
     */
    add_mesh(pos, nrm, uv, col, tri_mat) {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passArrayF32ToWasm0(pos, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(nrm, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF32ToWasm0(uv, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF32ToWasm0(col, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passArray32ToWasm0(tri_mat, wasm.__wbindgen_malloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 4, 4); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 4, 4); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.tracer_add_mesh(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
        return ret >>> 0;
    }
    /**
     * 8-bit RGBA, rows top to bottom. `srgb` for colour pictures, not for normal or roughness maps. Returns its slot.
     * @param {number} w
     * @param {number} h
     * @param {Uint8Array | number[]} rgba
     * @param {boolean} srgb
     * @returns {number}
     */
    add_texture(w, h, rgba, srgb) {
        const val2 = +w;
        const val3 = +h;
        const val4 = +srgb;
        const ptr0 = passArray8ToWasm0(rgba, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.tracer_add_texture(this.__wbg_ptr, val2, val3, ptr0, len0, val4);
        return ret;
    }
    /**
     * The exposure `grade` would pick for this picture, so a whole shot can share one value.
     * @param {number} key
     * @returns {number}
     */
    auto_exposure(key) {
        const ret = wasm.tracer_auto_exposure(this.__wbg_ptr, key);
        return ret;
    }
    /**
     * Raw accumulation for rows `y0..y1` (`band_stride` floats per pixel), so several workers can each draw a share and one of them finish the picture.
     * @param {number} y0
     * @param {number} y1
     * @returns {Float32Array}
     */
    band_data(y0, y1) {
        const ret = wasm.tracer_band_data(this.__wbg_ptr, y0, y1);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    static band_stride() {
        const ret = wasm.tracer_band_stride();
        return ret >>> 0;
    }
    /**
     * Share of the picture that already stopped, 0..1.
     * @returns {number}
     */
    calm_share() {
        const ret = wasm.tracer_calm_share(this.__wbg_ptr);
        return ret;
    }
    /**
     * Forget meshes, copies, materials and textures.
     */
    clear() {
        wasm.tracer_clear(this.__wbg_ptr);
    }
    /**
     * Forget the copies but keep the meshes and their trees, for the next frame of a movie. Add copies again, then `commit`.
     */
    clear_instances() {
        wasm.tracer_clear_instances(this.__wbg_ptr);
    }
    /**
     * Call after the last mesh, copy, material and light: builds the tree over the copies and the lamp list.
     */
    commit() {
        wasm.tracer_commit(this.__wbg_ptr);
    }
    /**
     * Distance from the camera per pixel, metres (1e8 and more is sky).
     * @returns {Float32Array}
     */
    depth_map() {
        const ret = wasm.tracer_depth_map(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    finish_pass() {
        wasm.tracer_finish_pass(this.__wbg_ptr);
    }
    /**
     * The finished picture as RGBA. `g`: exposure in stops, automatic exposure key (0 is off, then exposure is on top of it),
     * bloom, streak, vignette, grain, contrast, saturation, warmth -1..1, green -1..1, tone (0 ACES, 1 AgX, 2 none, 3 neutral), fringe,
     * bars (a ratio such as 2.39, 0 is none), shadow rgb, highlight rgb, sharpen, grain seed, fade 0..1, dither. Missing ones are neutral.
     * @param {boolean} denoise
     * @param {Float32Array | number[]} g
     * @returns {Uint8Array}
     */
    grade(denoise, g) {
        const val2 = +denoise;
        const ptr0 = passArrayF32ToWasm0(g, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.tracer_grade(this.__wbg_ptr, val2, ptr0, len0);
        var v3 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v3;
    }
    /**
     * @returns {number}
     */
    height() {
        const ret = wasm.tracer_height(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * 8-bit RGBA, tone mapped. `denoise` smooths with an edge-aware filter; `exposure` is in stops.
     * @param {boolean} denoise
     * @param {number} exposure
     * @returns {Uint8Array}
     */
    image(denoise, exposure) {
        const ret = wasm.tracer_image(this.__wbg_ptr, denoise, exposure);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Like `image`, with a finishing pass: `bloom` (0..1), `vignette` (0..1), `grain` (0..1), `contrast` and `saturation` around 1.
     * @param {boolean} denoise
     * @param {number} exposure
     * @param {number} bloom
     * @param {number} vignette
     * @param {number} grain
     * @param {number} contrast
     * @param {number} saturation
     * @returns {Uint8Array}
     */
    image_fx(denoise, exposure, bloom, vignette, grain, contrast, saturation) {
        const ret = wasm.tracer_image_fx(this.__wbg_ptr, denoise, exposure, bloom, vignette, grain, contrast, saturation);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @param {number} width
     * @param {number} height
     */
    constructor(width, height) {
        const ret = wasm.tracer_new(width, height);
        this.__wbg_ptr = ret;
        TracerFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * The same quick look with the finish of `grade` (its first two numbers are ignored: `exposure` is final), without glow, grain or
     * sharpening, so a picture keeps its colours when it is done.
     * @param {number} y0
     * @param {number} y1
     * @param {number} exposure
     * @param {Float32Array | number[]} g
     * @returns {Uint8Array}
     */
    preview_graded(y0, y1, exposure, g) {
        const val2 = +y0;
        const val3 = +y1;
        const val4 = +exposure;
        const ptr0 = passArrayF32ToWasm0(g, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.tracer_preview_graded(this.__wbg_ptr, val2, val3, val4, ptr0, len0);
        var v5 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v5;
    }
    /**
     * Quick look (no denoise) at rows `y0..y1`, as RGBA, for the live view while a render runs.
     * @param {number} y0
     * @param {number} y1
     * @param {number} exposure
     * @param {number} tone
     * @returns {Uint8Array}
     */
    preview_rows(y0, y1, exposure, tone) {
        const ret = wasm.tracer_preview_rows(this.__wbg_ptr, y0, y1, exposure, tone);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Puts rows from `band_data` in place.
     * @param {number} y0
     * @param {Float32Array | number[]} data
     */
    put_band(y0, data) {
        const val2 = +y0;
        const ptr0 = passArrayF32ToWasm0(data, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_put_band(this.__wbg_ptr, val2, ptr0, len0);
    }
    /**
     * Adds `passes` samples per pixel.
     * @param {number} passes
     */
    render(passes) {
        wasm.tracer_render(this.__wbg_ptr, passes);
    }
    /**
     * Adds samples to the rows from `y0` up to `y1` only, so a caller can report progress inside one pass.
     * Call `finish_pass` once every row of the pass has been drawn.
     * @param {number} y0
     * @param {number} y1
     */
    render_rows(y0, y1) {
        wasm.tracer_render_rows(this.__wbg_ptr, y0, y1);
    }
    reset() {
        wasm.tracer_reset(this.__wbg_ptr);
    }
    /**
     * @returns {number}
     */
    samples() {
        const ret = wasm.tracer_samples(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * A physical sky, 22 floats: sun direction xyz, sun power (20 is midday), haze 1..12, cloud cover 0..1, cloud size,
     * cloud seed, night (1 makes the sun a moon), horizon glow rgb, ground rgb, sun radius in degrees, sky strength, tint rgb, stars, high cloud.
     * @param {Float32Array | number[]} p
     */
    set_atmosphere(p) {
        const ptr0 = passArrayF32ToWasm0(p, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_atmosphere(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * position xyz, target xyz, up xyz, vertical fov (degrees), aperture radius, focus distance.
     * @param {Float32Array | number[]} c
     */
    set_camera(c) {
        const ptr0 = passArrayF32ToWasm0(c, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_camera(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Camera movement while the shutter is open: how far the position and the target travel. Call after `set_camera`.
     * @param {Float32Array | number[]} d
     */
    set_camera_motion(d) {
        const ptr0 = passArrayF32ToWasm0(d, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_camera_motion(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Every pixel looks at its own moment. `c`: kind (0 off, 1 rows, 2 columns, 3 rings, 4 around the middle, 5 the painted map), turns
     * (0 is one straight sweep), phase in turns, amount in shutters, and how much ordinary motion blur stays (1 is all of it).
     * Call before `commit`.
     * @param {Float32Array | number[]} c
     */
    set_clock(c) {
        const ptr0 = passArrayF32ToWasm0(c, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_clock(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Painted time for clock kind 5: one number per cell, 0 is the earliest moment and 1 the latest, rows top to bottom.
     * @param {number} w
     * @param {number} h
     * @param {Float32Array | number[]} d
     */
    set_clock_map(w, h, d) {
        const val2 = +w;
        const val3 = +h;
        const ptr0 = passArrayF32ToWasm0(d, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_clock_map(this.__wbg_ptr, val2, val3, ptr0, len0);
    }
    /**
     * Mirrors and shadows live at another moment than the body, in shutters: below 0 is the past. Call before `commit`.
     * @param {number} mirror
     * @param {number} shadow
     */
    set_delay(mirror, shadow) {
        wasm.tracer_set_delay(this.__wbg_ptr, mirror, shadow);
    }
    /**
     * horizon rgb, zenith rgb, ground rgb, intensity, sun direction xyz (towards the sun), sun rgb (radiance), sun angular radius in degrees,
     * and optionally a plain background rgb that only the camera sees.
     * @param {Float32Array | number[]} e
     */
    set_env(e) {
        const ptr0 = passArrayF32ToWasm0(e, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_env(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Surroundings as pictures, rgb floats, rows from up to down. Call after `set_env`, which still gives the sun and the background.
     * @param {number} w
     * @param {number} h
     * @param {Float32Array | number[]} sharp
     * @param {number} sw
     * @param {number} sh
     * @param {Float32Array | number[]} soft
     */
    set_env_map(w, h, sharp, sw, sh, soft) {
        const val3 = +w;
        const val4 = +h;
        const val5 = +sw;
        const val6 = +sh;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(sharp, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(soft, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.tracer_set_env_map(this.__wbg_ptr, val3, val4, ptr0, len0, val5, val6, ptr1, len1);
    }
    /**
     * density per metre (0 turns fog off), how fast it thins with height, base height, forward scattering 0..0.95, tint rgb, reach in metres.
     * @param {Float32Array | number[]} f
     */
    set_fog(f) {
        const ptr0 = passArrayF32ToWasm0(f, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_fog(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * A different number gives a different noise pattern; use the frame number in a movie.
     * @param {number} n
     */
    set_frame(n) {
        wasm.tracer_set_frame(this.__wbg_ptr, n);
    }
    /**
     * Sunlight lands as print dots this many metres apart (0 turns it off). The light a surface gets on average stays the same.
     * @param {number} metres
     */
    set_light_screen(metres) {
        wasm.tracer_set_light_screen(this.__wbg_ptr, metres);
    }
    /**
     * 12 floats per light: position xyz, radiant intensity rgb, spot axis xyz (pointing away from the
     * light), cos outer cone, cos inner cone (outer <= -1 means a point light), soft radius.
     * @param {Float32Array | number[]} l
     */
    set_lights(l) {
        const ptr0 = passArrayF32ToWasm0(l, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_lights(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * `mats`: 32 floats per material, see src/film/materials.js.
     * @param {Float32Array | number[]} mats
     */
    set_materials(mats) {
        const ptr0 = passArrayF32ToWasm0(mats, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_materials(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {number} n
     */
    set_max_bounces(n) {
        wasm.tracer_set_max_bounces(this.__wbg_ptr, n);
    }
    /**
     * Which rays meet the copies added from now on: camera 1, mirror 2, shadow 4, bounce 8, plus 16 times a group number.
     * Copies of one group that differ in these bits never shade or reflect each other, so a body can own a foreign shadow.
     * 15 is the ordinary world. `clear` and `clear_instances` go back to it.
     * @param {number} bits
     */
    set_rays(bits) {
        wasm.tracer_set_rays(this.__wbg_ptr, bits);
    }
    /**
     * Keep only these rows (`y0, y1` pairs, starting on multiples of 8), so several workers on a phone do not each hold a whole picture.
     * `band_data` and `preview_rows` then work for these rows only; `grade` and `image` need a tracer that holds every row.
     * @param {Uint32Array | number[]} pairs
     */
    set_rows(pairs) {
        const ptr0 = passArray32ToWasm0(pairs, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_rows(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {number} n
     */
    set_samples(n) {
        wasm.tracer_set_samples(this.__wbg_ptr, n);
    }
    /**
     * One mesh, one copy, short materials: what the 3D page and older callers send.
     * `pos` and `nrm` hold 9 floats per triangle (three vertices, xyz). `tri_mat` has one index per triangle.
     * `mats` has 12 floats per material: albedo rgb, metallic, roughness, emissive rgb, transmission, clearcoat, ior, (spare).
     * @param {Float32Array | number[]} pos
     * @param {Float32Array | number[]} nrm
     * @param {Uint32Array | number[]} tri_mat
     * @param {Float32Array | number[]} mats
     * @param {Float32Array | number[]} tri_col
     */
    set_scene(pos, nrm, tri_mat, mats, tri_col) {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passArrayF32ToWasm0(pos, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(nrm, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArray32ToWasm0(tri_mat, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF32ToWasm0(mats, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passArrayF32ToWasm0(tri_col, wasm.__wbindgen_malloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 4, 4); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 4, 4); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.tracer_set_scene(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
    }
    /**
     * Turning for the copies of the last `add_instances`: 6 floats each, axis times radians per shutter, then the point it turns around.
     * @param {Float32Array | number[]} s
     */
    set_spin(s) {
        const ptr0 = passArrayF32ToWasm0(s, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.tracer_set_spin(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Stop sampling 8 x 8 tiles whose noise is below this share of their brightness (0.02 is clean, 0 never stops).
     * @param {number} noise
     */
    set_stop(noise) {
        wasm.tracer_set_stop(this.__wbg_ptr, noise);
    }
    /**
     * rain 0..1, share of windows that are lit 0..1, seconds (moves water), brightest single sample allowed.
     * @param {number} wet
     * @param {number} lit
     * @param {number} time
     * @param {number} clamp
     */
    set_weather(wet, lit, time, clamp) {
        wasm.tracer_set_weather(this.__wbg_ptr, wet, lit, time, clamp);
    }
    /**
     * Triangles as seen: a mesh placed 100 times counts 100 times.
     * @returns {number}
     */
    triangles() {
        const ret = wasm.tracer_triangles(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    width() {
        const ret = wasm.tracer_width(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) Tracer.prototype[Symbol.dispose] = Tracer.prototype.free;

/**
 * One square of a material that repeats without a seam. `metres` is its side, `floor` reads it as ground instead of wall.
 * Returns four RGBA images of `size` x `size` after each other: colour (sRGB), normal, occlusion/roughness/metalness, glow
 * (sRGB, divided by its peak), then the peak as one little-endian f32.
 * @param {Float32Array | number[]} mat
 * @param {number} size
 * @param {number} metres
 * @param {boolean} floor
 * @param {number} wet
 * @returns {Uint8Array}
 */
export function bake_material(mat, size, metres, floor, wet) {
    const val2 = +size;
    const val3 = +metres;
    const val4 = +floor;
    const val5 = +wet;
    const ptr0 = passArrayF32ToWasm0(mat, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.bake_material(ptr0, len0, val2, val3, val4, val5);
    var v6 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v6;
}

/**
 * Linear colour of a material at points in the world (3 floats each), for land whose colour follows height and slope.
 * @param {Float32Array | number[]} mat
 * @param {Float32Array | number[]} pos
 * @param {Float32Array | number[]} nrm
 * @returns {Float32Array}
 */
export function material_colors(mat, pos, nrm) {
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passArrayF32ToWasm0(mat, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArrayF32ToWasm0(pos, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passArrayF32ToWasm0(nrm, wasm.__wbindgen_malloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    const ret = wasm.material_colors(ptr0, len0, ptr1, len1, ptr2, len2);
    var v4 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v4;
}

/**
 * The sky of `set_atmosphere` as an equirectangular picture, RGBA floats in linear light, first row straight down,
 * followed by the sun's light (rgb) and the average sky (rgb).
 * @param {Float32Array | number[]} p
 * @param {number} w
 * @param {number} h
 * @returns {Float32Array}
 */
export function sky_map(p, w, h) {
    const val2 = +w;
    const val3 = +h;
    const ptr0 = passArrayF32ToWasm0(p, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.sky_map(ptr0, len0, val2, val3);
    var v4 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v4;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./n0trace_bg.js": import0,
    };
}

const TracerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_tracer_free(ptr, 1));

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArray32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getUint32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getFloat32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat32ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('n0trace_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
