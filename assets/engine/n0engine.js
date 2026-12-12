/**
 * Room and launcher ambient kernels (n0-scene `ambient`): drifting dust and ray-vs-box picking. Positions stay in WASM
 * memory; JS reads them through a Float32Array view (`ptr()` + `memory.buffer`).
 */
export class N0Ambient {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        N0AmbientFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_n0ambient_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    dust_ptr() {
        const ret = wasm.n0ambient_dust_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    hits_ptr() {
        const ret = wasm.n0ambient_hits_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {boolean}
     */
    is_empty() {
        const ret = wasm.n0ambient_is_empty(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    len() {
        const ret = wasm.n0ambient_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} count
     * @param {number} seed
     * @param {Float32Array | number[]} min
     * @param {Float32Array | number[]} max
     * @param {number} floor_y
     * @param {number} respawn_y
     */
    constructor(count, seed, min, max, floor_y, respawn_y) {
        const val3 = +count;
        const val4 = +seed;
        const val5 = +floor_y;
        const val6 = +respawn_y;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(min, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(max, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.n0ambient_new(val3, val4, ptr0, len0, ptr1, len1, val5, val6);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        N0AmbientFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Ray against world-space boxes (min xyz, max xyz per box). Returns how many were hit; `hits_ptr()` holds their indices nearest first.
     * @param {number} ox
     * @param {number} oy
     * @param {number} oz
     * @param {number} dx
     * @param {number} dy
     * @param {number} dz
     * @param {Float32Array | number[]} boxes
     * @returns {number}
     */
    pick(ox, oy, oz, dx, dy, dz, boxes) {
        const val2 = +ox;
        const val3 = +oy;
        const val4 = +oz;
        const val5 = +dx;
        const val6 = +dy;
        const val7 = +dz;
        const ptr0 = passArrayF32ToWasm0(boxes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0ambient_pick(this.__wbg_ptr, val2, val3, val4, val5, val6, val7, ptr0, len0);
        return ret >>> 0;
    }
    /**
     * @param {number} dt
     */
    step(dt) {
        wasm.n0ambient_step(this.__wbg_ptr, dt);
    }
}
if (Symbol.dispose) N0Ambient.prototype[Symbol.dispose] = N0Ambient.prototype.free;

export class N0Engine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        N0EngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_n0engine_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    alpha() {
        const ret = wasm.n0engine_alpha(this.__wbg_ptr);
        return ret;
    }
    clear_error() {
        wasm.n0engine_clear_error(this.__wbg_ptr);
    }
    /**
     * @returns {number}
     */
    cmd_capacity() {
        const ret = wasm.n0engine_cmd_capacity(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    cmd_ptr() {
        const ret = wasm.n0engine_cmd_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Frustum-cull the scene with a column-major view-projection matrix; visible world matrices land in `visible_ptr`.
     * @param {Float32Array | number[]} view_proj
     * @returns {number}
     */
    cull(view_proj) {
        const ptr0 = passArrayF32ToWasm0(view_proj, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0engine_cull(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {Uint8Array | number[]} bytes
     * @param {Float32Array} h
     * @returns {number}
     */
    delta_apply(bytes, h) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.n0engine_delta_apply(this.__wbg_ptr, ptr0, len0, ptr1, len1, h);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {Float32Array | number[]} h
     * @param {Float32Array | number[]} base
     * @returns {Uint8Array}
     */
    delta_encode(h, base) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(base, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.n0engine_delta_encode(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v3 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v3;
    }
    /**
     * @returns {number}
     */
    dt() {
        const ret = wasm.n0engine_dt(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {Float32Array} h
     * @param {number} iterations
     * @param {number} talus
     */
    erode_cpu(h, iterations, talus) {
        const val2 = +iterations;
        const val3 = +talus;
        var ptr0 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0engine_erode_cpu(this.__wbg_ptr, ptr0, len0, h, val2, val3);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @returns {number}
     */
    events_len() {
        const ret = wasm.n0engine_events_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    events_ptr() {
        const ret = wasm.n0engine_events_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} words
     * @returns {number}
     */
    flush_commands(words) {
        const ret = wasm.n0engine_flush_commands(this.__wbg_ptr, words);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Record a frame time (ms) and advance the clock; returns the number of fixed steps to run.
     * @param {number} raw_ms
     * @returns {number}
     */
    frame(raw_ms) {
        const ret = wasm.n0engine_frame(this.__wbg_ptr, raw_ms);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    grass_cols_ptr() {
        const ret = wasm.n0engine_grass_cols_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    grass_mats_ptr() {
        const ret = wasm.n0engine_grass_mats_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {boolean}
     */
    static has_gpu_support() {
        const ret = wasm.n0engine_has_gpu_support();
        return ret !== 0;
    }
    /**
     * @param {number} handle
     * @returns {boolean}
     */
    is_alive(handle) {
        const ret = wasm.n0engine_is_alive(this.__wbg_ptr, handle);
        return ret !== 0;
    }
    /**
     * @returns {string}
     */
    last_error() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.n0engine_last_error(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    mesh_p_ptr() {
        const ret = wasm.n0engine_mesh_p_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    mesh_t_len() {
        const ret = wasm.n0engine_mesh_t_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    mesh_t_ptr() {
        const ret = wasm.n0engine_mesh_t_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    constructor() {
        const ret = wasm.n0engine_new();
        this.__wbg_ptr = ret;
        N0EngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * JS measures a kernel call (it has the clock) and reports it here so the totals sit next to frame stats.
     * @param {number} ms
     */
    record_kernel(ms) {
        wasm.n0engine_record_kernel(this.__wbg_ptr, ms);
    }
    /**
     * @param {number} seed
     * @param {boolean} blank
     * @param {Float32Array | number[]} h
     * @param {Uint8Array | number[]} paint
     * @param {number} max
     * @returns {number}
     */
    scatter_grass(seed, blank, h, paint, max) {
        const val3 = +seed;
        const val4 = +blank;
        const val5 = +max;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(h, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(paint, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.n0engine_scatter_grass(this.__wbg_ptr, val3, val4, ptr0, len0, ptr1, len1, val5);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @returns {number}
     */
    scene_len() {
        const ret = wasm.n0engine_scene_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {string} json
     * @returns {number}
     */
    scene_load_json(json) {
        const ptr0 = passStringToWasm0(json, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0engine_scene_load_json(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @returns {string}
     */
    scene_to_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.n0engine_scene_to_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Fills the engine's grid buffer (`sdf_ptr`, returned length) for a triangle mesh; `dims` is [nx, ny, nz], `min` the grid origin.
     * @param {Float32Array | number[]} positions
     * @param {Uint32Array | number[]} indices
     * @param {Float64Array | number[]} min
     * @param {number} cell
     * @param {Uint32Array | number[]} dims
     * @param {boolean} watertight
     * @param {number} shell
     * @returns {number}
     */
    sdf_grid(positions, indices, min, cell, dims, watertight, shell) {
        const val5 = +cell;
        const val6 = +watertight;
        const val7 = +shell;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passArrayF32ToWasm0(positions, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(indices, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF64ToWasm0(min, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArray32ToWasm0(dims, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 4, 4); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 8, 8); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.n0engine_sdf_grid(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, val5, ptr3, len3, val6, val7);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * SDF surface-nets core. `nodes` is the flattened tree (see src/sdf/rustmesh.js). Returns the vertex count, or -1 past the vertex limit.
     * @param {Float64Array | number[]} nodes
     * @param {Float64Array | number[]} o
     * @param {Uint32Array | number[]} n
     * @param {number} h
     * @param {number} lp
     * @param {boolean} sharp
     * @param {number} refine
     * @param {number} max_verts
     * @returns {number}
     */
    sdf_mesh(nodes, o, n, h, lp, sharp, refine, max_verts) {
        const val4 = +h;
        const val5 = +lp;
        const val6 = +sharp;
        const val7 = +refine;
        const val8 = +max_verts;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passArrayF64ToWasm0(nodes, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(o, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArray32ToWasm0(n, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        const ret = wasm.n0engine_sdf_mesh(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, val4, val5, val6, val7, val8);
        return ret;
    }
    /**
     * @returns {number}
     */
    sdf_ptr() {
        const ret = wasm.n0engine_sdf_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Writes [fps, avg ms, median ms, p95 ms, p99 ms, max ms, samples, kernel ms, kernel calls] into `out`.
     * @param {Float64Array} out
     */
    stats_into(out) {
        var ptr0 = passArrayF64ToWasm0(out, wasm.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN;
        wasm.n0engine_stats_into(this.__wbg_ptr, ptr0, len0, out);
    }
    /**
     * Generate heights (and biome paint) into engine-owned buffers; read them with the views below.
     * @param {number} seed
     * @param {number} preset
     */
    terrain_generate(seed, preset) {
        const ret = wasm.n0engine_terrain_generate(this.__wbg_ptr, seed, preset);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @returns {number}
     */
    terrain_h_len() {
        const ret = wasm.n0engine_terrain_h_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    terrain_h_ptr() {
        const ret = wasm.n0engine_terrain_h_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    terrain_paint_len() {
        const ret = wasm.n0engine_terrain_paint_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    terrain_paint_ptr() {
        const ret = wasm.n0engine_terrain_paint_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {string}
     */
    static version() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.n0engine_version();
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    visible_ptr() {
        const ret = wasm.n0engine_visible_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) N0Engine.prototype[Symbol.dispose] = N0Engine.prototype.free;

/**
 * Launcher kernels (n0-scene `launcher`): prefetch routing, URL cache class, springs for icon and door motion, the room's small animations.
 */
export class N0Launcher {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        N0LauncherFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_n0launcher_free(ptr, 0);
    }
    /**
     * @param {string} path
     * @param {string} query
     * @returns {number}
     */
    static cache_class(path, query) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(path, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(query, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.n0launcher_cache_class(ptr0, len0, ptr1, len1);
        return ret;
    }
    /**
     * @param {number} apps
     */
    constructor(apps) {
        const ret = wasm.n0launcher_new(apps);
        this.__wbg_ptr = ret;
        N0LauncherFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * event 0 = idle, 1 = intent. Returns the number of (app, depth) pairs; read them with `plan_ptr()` as u32 pairs (depth 1 = deep).
     * @param {number} event
     * @param {number} app
     * @param {number} last
     * @param {boolean} save
     * @returns {number}
     */
    plan(event, app, last, save) {
        const ret = wasm.n0launcher_plan(this.__wbg_ptr, event, app, last, save);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    plan_ptr() {
        const ret = wasm.n0launcher_plan_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) N0Launcher.prototype[Symbol.dispose] = N0Launcher.prototype.free;

export class N0RoomAnim {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        N0RoomAnimFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_n0roomanim_free(ptr, 0);
    }
    /**
     * @param {Float32Array | number[]} phase
     * @param {Float32Array | number[]} speed
     */
    constructor(phase, speed) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(phase, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(speed, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.n0roomanim_new(ptr0, len0, ptr1, len1);
        this.__wbg_ptr = ret;
        N0RoomAnimFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    out_len() {
        const ret = wasm.n0roomanim_out_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    out_ptr() {
        const ret = wasm.n0roomanim_out_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {boolean} blinds_up
     * @param {boolean} drawer_open
     * @param {boolean} kb_up
     */
    set_targets(blinds_up, drawer_open, kb_up) {
        wasm.n0roomanim_set_targets(this.__wbg_ptr, blinds_up, drawer_open, kb_up);
    }
    /**
     * @param {number} t
     * @param {number} dt
     */
    step(t, dt) {
        wasm.n0roomanim_step(this.__wbg_ptr, t, dt);
    }
}
if (Symbol.dispose) N0RoomAnim.prototype[Symbol.dispose] = N0RoomAnim.prototype.free;

export class N0Springs {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        N0SpringsFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_n0springs_free(ptr, 0);
    }
    /**
     * @returns {boolean}
     */
    is_empty() {
        const ret = wasm.n0springs_is_empty(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    len() {
        const ret = wasm.n0springs_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} n
     * @param {number} response
     */
    constructor(n, response) {
        const ret = wasm.n0springs_new(n, response);
        this.__wbg_ptr = ret;
        N0SpringsFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {number} i
     * @param {number} t
     */
    set_target(i, t) {
        wasm.n0springs_set_target(this.__wbg_ptr, i, t);
    }
    /**
     * @param {number} i
     * @param {number} t
     */
    snap(i, t) {
        wasm.n0springs_snap(this.__wbg_ptr, i, t);
    }
    /**
     * Returns true while anything is still moving.
     * @param {number} dt
     * @returns {boolean}
     */
    step(dt) {
        const ret = wasm.n0springs_step(this.__wbg_ptr, dt);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    values_ptr() {
        const ret = wasm.n0springs_values_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) N0Springs.prototype[Symbol.dispose] = N0Springs.prototype.free;

/**
 * Sparse SDF voxel world (M2). One object per world; meshes come out through typed-array views like everything else.
 */
export class N0Voxel {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        N0VoxelFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_n0voxel_free(ptr, 0);
    }
    /**
     * `v` = [ax, ay, az, bx, by, bz, r, k]; op 0 add, 1 dig, 2 paint; shape 0 sphere, 1 box, 2 capsule a to b. Returns samples changed.
     * @param {number} op
     * @param {number} shape
     * @param {Float64Array | number[]} v
     * @param {number} mat
     * @returns {number}
     */
    brush(op, shape, v, mat) {
        const val2 = +op;
        const val3 = +shape;
        const val4 = +mat;
        const ptr0 = passArrayF64ToWasm0(v, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0voxel_brush(this.__wbg_ptr, val2, val3, ptr0, len0, val4);
        return ret >>> 0;
    }
    /**
     * Chunk keys a brush can touch, flat [cx, cy, cz, ...]; snapshot them before and after a brush for undo.
     * @param {number} shape
     * @param {Float64Array | number[]} v
     * @returns {Int32Array}
     */
    brush_keys(shape, v) {
        const val2 = +shape;
        const ptr0 = passArrayF64ToWasm0(v, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0voxel_brush_keys(this.__wbg_ptr, val2, ptr0, len0);
        var v3 = getArrayI32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v3;
    }
    /**
     * @returns {number}
     */
    chunk_count() {
        const ret = wasm.n0voxel_chunk_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    static chunk_size() {
        const ret = wasm.n0voxel_chunk_size();
        return ret >>> 0;
    }
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    dist_at(x, y, z) {
        const ret = wasm.n0voxel_dist_at(this.__wbg_ptr, x, y, z);
        return ret;
    }
    /**
     * @returns {number}
     */
    edited_count() {
        const ret = wasm.n0voxel_edited_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Base ground height on an n x n grid (see voxel.rs far_heights).
     * @param {number} x0
     * @param {number} z0
     * @param {number} step
     * @param {number} n
     * @returns {Float32Array}
     */
    far_heights(x0, z0, step, n) {
        const ret = wasm.n0voxel_far_heights(this.__wbg_ptr, x0, z0, step, n);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    idx_len() {
        const ret = wasm.n0voxel_idx_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    idx_ptr() {
        const ret = wasm.n0voxel_idx_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {Uint8Array | number[]} bytes
     * @returns {number}
     */
    load(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0voxel_load(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @returns {number}
     */
    mat_ptr() {
        const ret = wasm.n0voxel_mat_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Mesh one chunk; returns the triangle count (0 = nothing to draw). Read the result through the *_ptr/*_len views before the next call.
     * @param {number} cx
     * @param {number} cy
     * @param {number} cz
     * @returns {number}
     */
    mesh_chunk(cx, cy, cz) {
        const ret = wasm.n0voxel_mesh_chunk(this.__wbg_ptr, cx, cy, cz);
        return ret >>> 0;
    }
    /**
     * @param {number} seed
     * @param {number} level
     * @param {number} amp
     * @param {number} freq
     * @param {number} h
     */
    constructor(seed, level, amp, freq, h) {
        const ret = wasm.n0voxel_new(seed, level, amp, freq, h);
        this.__wbg_ptr = ret;
        N0VoxelFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    nrm_ptr() {
        const ret = wasm.n0voxel_nrm_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    pos_len() {
        const ret = wasm.n0voxel_pos_len(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    pos_ptr() {
        const ret = wasm.n0voxel_pos_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Sphere-trace; hit distance or -1.
     * @param {number} ox
     * @param {number} oy
     * @param {number} oz
     * @param {number} dx
     * @param {number} dy
     * @param {number} dz
     * @param {number} max
     * @returns {number}
     */
    raycast(ox, oy, oz, dx, dy, dz, max) {
        const ret = wasm.n0voxel_raycast(this.__wbg_ptr, ox, oy, oz, dx, dy, dz, max);
        return ret;
    }
    /**
     * @param {Uint8Array | number[]} bytes
     * @returns {number}
     */
    restore(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0voxel_restore(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @returns {Uint8Array}
     */
    save() {
        const ret = wasm.n0voxel_save(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @param {Int32Array | number[]} keys
     * @returns {Uint8Array}
     */
    snapshot(keys) {
        const ptr0 = passArray32ToWasm0(keys, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.n0voxel_snapshot(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v2;
    }
    /**
     * Stale chunks, flat [cx, cy, cz, ...], drained.
     * @returns {Int32Array}
     */
    take_dirty() {
        const ret = wasm.n0voxel_take_dirty(this.__wbg_ptr);
        var v1 = getArrayI32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
}
if (Symbol.dispose) N0Voxel.prototype[Symbol.dispose] = N0Voxel.prototype.free;

/**
 * Height-map displacement of a mesh in one call (full buffers in, full buffers out; stateless, safe to run in a worker).
 * Returns `[positions..., normals...]`, 3 floats per vertex each. See `n0_scene::displace`.
 * @param {Float32Array | number[]} pos
 * @param {Float32Array | number[]} dir
 * @param {Float32Array | number[]} uv
 * @param {Uint32Array | number[]} idx
 * @param {Float32Array | number[]} map
 * @param {number} w
 * @param {number} h
 * @param {number} amount
 * @returns {Float32Array}
 */
export function displace_mesh(pos, dir, uv, idx, map, w, h, amount) {
    const val6 = +w;
    const val7 = +h;
    const val8 = +amount;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
    try {
        ptr0 = passArrayF32ToWasm0(pos, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArrayF32ToWasm0(dir, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passArrayF32ToWasm0(uv, wasm.__wbindgen_malloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passArray32ToWasm0(idx, wasm.__wbindgen_malloc);
        len3 = WASM_VECTOR_LEN;
        ptr4 = passArrayF32ToWasm0(map, wasm.__wbindgen_malloc);
        len4 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 4, 4); }
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 4, 4); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    const ret = wasm.displace_mesh(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, val6, val7, val8);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v9 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v9;
}

/**
 * Voronoi prefracture of a box (see n0-scene fracture.rs). Returns the flat encoding documented there.
 * @param {number} hx
 * @param {number} hy
 * @param {number} hz
 * @param {number} count
 * @param {number} seed
 * @param {number} ix
 * @param {number} iy
 * @param {number} iz
 * @returns {Float32Array}
 */
export function fracture_box(hx, hy, hz, count, seed, ix, iy, iz) {
    const ret = wasm.fracture_box(hx, hy, hz, count, seed, ix, iy, iz);
    var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

export function start() {
    wasm.start();
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_copy_to_typed_array_680b191e71920dc1: function(arg0, arg1, arg2) {
            new Uint8Array(arg2.buffer, arg2.byteOffset, arg2.byteLength).set(getArrayU8FromWasm0(arg0, arg1));
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_error_e08052073e03db48: function(arg0, arg1) {
            console.error(getStringFromWasm0(arg0, arg1));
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
        "./n0engine_bg.js": import0,
    };
}

const N0AmbientFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_n0ambient_free(ptr, 1));
const N0EngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_n0engine_free(ptr, 1));
const N0LauncherFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_n0launcher_free(ptr, 1));
const N0RoomAnimFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_n0roomanim_free(ptr, 1));
const N0SpringsFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_n0springs_free(ptr, 1));
const N0VoxelFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_n0voxel_free(ptr, 1));

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayI32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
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

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

let cachedInt32ArrayMemory0 = null;
function getInt32ArrayMemory0() {
    if (cachedInt32ArrayMemory0 === null || cachedInt32ArrayMemory0.byteLength === 0) {
        cachedInt32ArrayMemory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32ArrayMemory0;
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

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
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

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat32ArrayMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedInt32ArrayMemory0 = null;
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
        module_or_path = new URL('n0engine_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
