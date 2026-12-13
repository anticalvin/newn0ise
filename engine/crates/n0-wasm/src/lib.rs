//! JS/WASM interop. One `N0Engine` object per page. Hot data never crosses by value: buffers live in WebAssembly memory
//! and JS reads them through typed-array views (`*_ptr()` + `memory.buffer`); per frame there is one `frame()` call, and
//! scene edits arrive as a single batched command buffer.
use n0_assets::Handle;
use n0_engine::Engine;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_namespace = console)]
    fn error(s: &str);
}

fn js_err(e: n0_engine::EngineError) -> JsError {
    JsError::new(&format!("n0[{}] {}", e.code(), e))
}

#[wasm_bindgen(start)]
fn start() {
    std::panic::set_hook(Box::new(|i| error(&format!("n0 engine panic: {i}"))));
}

#[wasm_bindgen]
pub struct N0Engine {
    e: Engine,
    dt: f64,
    alpha: f64,
}

#[wasm_bindgen]
impl N0Engine {
    #[wasm_bindgen(constructor)]
    pub fn new() -> N0Engine {
        N0Engine {
            e: Engine::new(),
            dt: 0.0,
            alpha: 0.0,
        }
    }
    pub fn version() -> String {
        env!("CARGO_PKG_VERSION").to_string()
    }
    pub fn has_gpu_support() -> bool {
        cfg!(feature = "gpu")
    }

    // ---- frame loop and instrumentation: one call per rendered frame ----
    /// Record a frame time (ms) and advance the clock; returns the number of fixed steps to run.
    pub fn frame(&mut self, raw_ms: f64) -> u32 {
        let (dt, steps, a) = self.e.frame(raw_ms);
        self.dt = dt;
        self.alpha = a;
        steps
    }
    pub fn dt(&self) -> f64 {
        self.dt
    }
    pub fn alpha(&self) -> f64 {
        self.alpha
    }
    /// Writes [fps, avg ms, median ms, p95 ms, p99 ms, max ms, samples, kernel ms, kernel calls] into `out`.
    pub fn stats_into(&mut self, out: &mut [f64]) {
        let s = self.e.summary();
        let v = [
            s.fps,
            s.avg_ms,
            s.median_ms,
            s.p95_ms,
            s.p99_ms,
            s.max_ms,
            s.samples as f64,
            self.e.stats.kernel_ms,
            self.e.stats.kernel_calls as f64,
        ];
        for (o, x) in out.iter_mut().zip(v) {
            *o = x;
        }
    }
    /// JS measures a kernel call (it has the clock) and reports it here so the totals sit next to frame stats.
    pub fn record_kernel(&mut self, ms: f64) {
        self.e.stats.record_kernel(ms);
    }
    pub fn last_error(&self) -> String {
        self.e
            .last_error
            .as_ref()
            .map(|e| e.to_string())
            .unwrap_or_default()
    }
    pub fn clear_error(&mut self) {
        self.e.last_error = None;
    }

    // ---- terrain ----
    /// Generate heights (and biome paint) into engine-owned buffers; read them with the views below.
    pub fn terrain_generate(&mut self, seed: i32, preset: u8) -> Result<(), JsError> {
        self.e.terrain_generate(seed, preset).map_err(js_err)
    }
    pub fn terrain_h_ptr(&self) -> *const f32 {
        self.e.terrain_h.as_ptr()
    }
    pub fn terrain_h_len(&self) -> usize {
        self.e.terrain_h.len()
    }
    pub fn terrain_paint_ptr(&self) -> *const u8 {
        self.e.terrain_paint.as_ptr()
    }
    pub fn terrain_paint_len(&self) -> usize {
        self.e.terrain_paint.len()
    }
    pub fn erode_cpu(&mut self, h: &mut [f32], iterations: u32, talus: f32) -> Result<(), JsError> {
        self.e.erode(h, iterations, talus).map_err(js_err)
    }
    pub fn scatter_grass(
        &mut self,
        seed: i32,
        blank: bool,
        h: &[f32],
        paint: &[u8],
        max: usize,
    ) -> Result<u32, JsError> {
        self.e
            .scatter_grass(seed, blank, h, paint, max)
            .map(|n| n as u32)
            .map_err(js_err)
    }
    pub fn grass_mats_ptr(&self) -> *const f32 {
        self.e.grass_mats.as_ptr()
    }
    pub fn grass_cols_ptr(&self) -> *const f32 {
        self.e.grass_cols.as_ptr()
    }
    pub fn delta_encode(&self, h: &[f32], base: &[f32]) -> Result<Vec<u8>, JsError> {
        self.e.delta_encode(h, base).map_err(js_err)
    }
    pub fn delta_apply(&mut self, bytes: &[u8], h: &mut [f32]) -> Result<u32, JsError> {
        self.e
            .delta_apply(bytes, h)
            .map(|n| n as u32)
            .map_err(js_err)
    }

    // ---- Studio: mesh to signed-distance grid (booleans) ----
    /// Fills the engine's grid buffer (`sdf_ptr`, returned length) for a triangle mesh; `dims` is [nx, ny, nz], `min` the grid origin.
    pub fn sdf_grid(
        &mut self,
        positions: &[f32],
        indices: &[u32],
        min: &[f64],
        cell: f64,
        dims: &[u32],
        watertight: bool,
        shell: f64,
    ) -> Result<u32, JsError> {
        if min.len() != 3 || dims.len() != 3 {
            return Err(JsError::new("min and dims need 3 values"));
        }
        self.e
            .sdf_grid(
                positions,
                indices,
                [min[0], min[1], min[2]],
                cell,
                [dims[0] as usize, dims[1] as usize, dims[2] as usize],
                watertight,
                shell,
            )
            .map(|n| n as u32)
            .map_err(js_err)
    }
    pub fn sdf_ptr(&self) -> *const f32 {
        self.e.sdf_out.as_ptr()
    }
    /// SDF surface-nets core. `nodes` is the flattened tree (see src/sdf/rustmesh.js). Returns the vertex count, or -1 past the vertex limit.
    #[allow(clippy::too_many_arguments)]
    pub fn sdf_mesh(
        &mut self,
        nodes: &[f64],
        o: &[f64],
        n: &[u32],
        h: f64,
        lp: f64,
        sharp: bool,
        refine: u32,
        max_verts: u32,
    ) -> f64 {
        match self.e.sdf_mesh(
            nodes,
            [o[0], o[1], o[2]],
            [n[0] as usize, n[1] as usize, n[2] as usize],
            h,
            lp,
            sharp,
            refine,
            max_verts as usize,
        ) {
            Some((nv, _)) => nv as f64,
            None => -1.0,
        }
    }
    pub fn mesh_p_ptr(&self) -> *const f32 {
        self.e.mesh_p.as_ptr()
    }
    pub fn mesh_t_ptr(&self) -> *const u32 {
        self.e.mesh_t.as_ptr()
    }
    pub fn mesh_t_len(&self) -> u32 {
        self.e.mesh_t.len() as u32
    }

    // ---- scene: batched commands in, events out ----
    pub fn cmd_ptr(&mut self) -> *mut u32 {
        self.e.cmd.as_mut_ptr()
    }
    pub fn cmd_capacity(&self) -> usize {
        self.e.cmd.len()
    }
    pub fn flush_commands(&mut self, words: usize) -> Result<u32, JsError> {
        self.e
            .flush_commands(words)
            .map(|n| n as u32)
            .map_err(js_err)
    }
    pub fn events_ptr(&self) -> *const u32 {
        self.e.events.as_ptr()
    }
    pub fn events_len(&self) -> usize {
        self.e.events.len()
    }
    pub fn scene_len(&self) -> usize {
        self.e.scene.len()
    }
    pub fn is_alive(&self, handle: u32) -> bool {
        self.e.scene.is_alive(Handle(handle))
    }
    /// Frustum-cull the scene with a column-major view-projection matrix; visible world matrices land in `visible_ptr`.
    pub fn cull(&mut self, view_proj: &[f32]) -> Result<u32, JsError> {
        self.e.cull(view_proj).map(|n| n as u32).map_err(js_err)
    }
    pub fn visible_ptr(&self) -> *const f32 {
        self.e.visible.as_ptr()
    }
    pub fn scene_to_json(&self) -> String {
        self.e.scene.to_json()
    }
    pub fn scene_load_json(&mut self, json: &str) -> Result<u32, JsError> {
        self.e
            .scene
            .load_json(json)
            .map(|m| m.len() as u32)
            .map_err(|m| js_err(n0_engine::EngineError::Decode(m)))
    }
}
/// Sparse SDF voxel world (M2). One object per world; meshes come out through typed-array views like everything else.
#[wasm_bindgen]
pub struct N0Voxel {
    w: n0_scene::voxel::VoxelWorld,
    m: n0_scene::voxel::Mesh,
}
#[wasm_bindgen]
impl N0Voxel {
    #[wasm_bindgen(constructor)]
    pub fn new(seed: i32, level: f64, amp: f64, freq: f64, h: f64) -> N0Voxel {
        N0Voxel {
            w: n0_scene::voxel::VoxelWorld::new(
                n0_scene::voxel::Base {
                    seed,
                    level,
                    amp,
                    freq,
                },
                h,
            ),
            m: Default::default(),
        }
    }
    pub fn chunk_size() -> u32 {
        n0_scene::voxel::N as u32
    }
    /// `v` = [ax, ay, az, bx, by, bz, r, k]; op 0 add, 1 dig, 2 paint; shape 0 sphere, 1 box, 2 capsule a to b. Returns samples changed.
    pub fn brush(&mut self, op: u8, shape: u8, v: &[f64], mat: u8) -> u32 {
        if v.len() < 8 {
            return 0;
        }
        self.w.brush(
            op,
            shape,
            [v[0], v[1], v[2]],
            [v[3], v[4], v[5]],
            v[6],
            v[7],
            mat,
        ) as u32
    }
    /// Chunk keys a brush can touch, flat [cx, cy, cz, ...]; snapshot them before and after a brush for undo.
    pub fn brush_keys(&self, shape: u8, v: &[f64]) -> Vec<i32> {
        if v.len() < 8 {
            return vec![];
        }
        self.w
            .brush_keys(shape, [v[0], v[1], v[2]], [v[3], v[4], v[5]], v[6], v[7])
            .into_iter()
            .flatten()
            .collect()
    }
    pub fn snapshot(&self, keys: &[i32]) -> Vec<u8> {
        let k: Vec<[i32; 3]> = keys.as_chunks::<3>().0.to_vec();
        self.w.snapshot(&k)
    }
    pub fn restore(&mut self, bytes: &[u8]) -> Result<u32, JsError> {
        self.w
            .restore(bytes)
            .map(|n| n as u32)
            .map_err(|e| JsError::new(&e))
    }
    /// Stale chunks, flat [cx, cy, cz, ...], drained.
    pub fn take_dirty(&mut self) -> Vec<i32> {
        self.w.take_dirty().into_iter().flatten().collect()
    }
    /// Mesh one chunk; returns the triangle count (0 = nothing to draw). Read the result through the *_ptr/*_len views before the next call.
    pub fn mesh_chunk(&mut self, cx: i32, cy: i32, cz: i32) -> u32 {
        self.w.mesh_chunk([cx, cy, cz], &mut self.m);
        (self.m.idx.len() / 3) as u32
    }
    pub fn pos_ptr(&self) -> *const f32 {
        self.m.pos.as_ptr()
    }
    pub fn pos_len(&self) -> usize {
        self.m.pos.len()
    }
    pub fn nrm_ptr(&self) -> *const f32 {
        self.m.nrm.as_ptr()
    }
    pub fn mat_ptr(&self) -> *const u8 {
        self.m.mat.as_ptr()
    }
    pub fn idx_ptr(&self) -> *const u32 {
        self.m.idx.as_ptr()
    }
    pub fn idx_len(&self) -> usize {
        self.m.idx.len()
    }
    /// Sphere-trace; hit distance or -1.
    pub fn raycast(&self, ox: f64, oy: f64, oz: f64, dx: f64, dy: f64, dz: f64, max: f64) -> f64 {
        self.w.raycast([ox, oy, oz], [dx, dy, dz], max)
    }
    pub fn dist_at(&self, x: f64, y: f64, z: f64) -> f64 {
        self.w.dist_at([x, y, z])
    }
    pub fn save(&self) -> Vec<u8> {
        self.w.save()
    }
    pub fn load(&mut self, bytes: &[u8]) -> Result<u32, JsError> {
        self.w
            .load(bytes)
            .map(|n| n as u32)
            .map_err(|e| JsError::new(&e))
    }
    /// Base ground height on an n x n grid (see voxel.rs far_heights).
    pub fn far_heights(&self, x0: f64, z0: f64, step: f64, n: u32) -> Vec<f32> {
        let mut v = Vec::new();
        self.w.far_heights(x0, z0, step, n as usize, &mut v);
        v
    }
    pub fn chunk_count(&self) -> u32 {
        self.w.chunk_count() as u32
    }
    pub fn edited_count(&self) -> u32 {
        self.w.edited_count() as u32
    }
}
/// Voronoi prefracture of a box (see n0-scene fracture.rs). Returns the flat encoding documented there.
#[wasm_bindgen]
pub fn fracture_box(
    hx: f64,
    hy: f64,
    hz: f64,
    count: u32,
    seed: i32,
    ix: f64,
    iy: f64,
    iz: f64,
) -> Vec<f32> {
    n0_scene::fracture::encode(&n0_scene::fracture::fracture_box(
        [hx, hy, hz],
        count as usize,
        seed,
        [ix, iy, iz],
    ))
}

/// Room and launcher ambient kernels (n0-scene `ambient`): drifting dust and ray-vs-box picking. Positions stay in WASM
/// memory; JS reads them through a Float32Array view (`ptr()` + `memory.buffer`).
#[wasm_bindgen]
pub struct N0Ambient {
    dust: n0_scene::ambient::Dust,
    hits: Vec<u32>,
}
#[wasm_bindgen]
impl N0Ambient {
    #[wasm_bindgen(constructor)]
    pub fn new(
        count: u32,
        seed: i32,
        min: &[f32],
        max: &[f32],
        floor_y: f32,
        respawn_y: f32,
    ) -> Result<N0Ambient, JsError> {
        if min.len() < 3 || max.len() < 3 {
            return Err(JsError::new("n0[ambient] min and max need 3 numbers each"));
        }
        Ok(N0Ambient {
            dust: n0_scene::ambient::Dust::new(
                count.min(20000) as usize,
                seed,
                [min[0], min[1], min[2]],
                [max[0], max[1], max[2]],
                floor_y,
                respawn_y,
            ),
            hits: Vec::new(),
        })
    }
    pub fn len(&self) -> u32 {
        self.dust.len() as u32
    }
    pub fn is_empty(&self) -> bool {
        self.dust.is_empty()
    }
    pub fn dust_ptr(&self) -> *const f32 {
        self.dust.positions().as_ptr()
    }
    pub fn step(&mut self, dt: f32) {
        self.dust.step(dt)
    }
    /// Ray against world-space boxes (min xyz, max xyz per box). Returns how many were hit; `hits_ptr()` holds their indices nearest first.
    pub fn pick(
        &mut self,
        ox: f32,
        oy: f32,
        oz: f32,
        dx: f32,
        dy: f32,
        dz: f32,
        boxes: &[f32],
    ) -> u32 {
        n0_scene::ambient::pick_boxes([ox, oy, oz], [dx, dy, dz], boxes, &mut self.hits) as u32
    }
    pub fn hits_ptr(&self) -> *const u32 {
        self.hits.as_ptr()
    }
}

/// Launcher kernels (n0-scene `launcher`): prefetch routing, URL cache class, springs for icon and door motion, the room's small animations.
#[wasm_bindgen]
pub struct N0Launcher {
    router: n0_scene::launcher::Router,
    plan: Vec<u32>,
}
#[wasm_bindgen]
impl N0Launcher {
    #[wasm_bindgen(constructor)]
    pub fn new(apps: u32) -> N0Launcher {
        N0Launcher {
            router: n0_scene::launcher::Router::new(apps as usize),
            plan: Vec::new(),
        }
    }
    /// event 0 = idle, 1 = intent. Returns the number of (app, depth) pairs; read them with `plan_ptr()` as u32 pairs (depth 1 = deep).
    pub fn plan(&mut self, event: u8, app: i32, last: i32, save: bool) -> u32 {
        let ev = if event == 1 {
            n0_scene::launcher::Event::Intent
        } else {
            n0_scene::launcher::Event::Idle
        };
        self.plan.clear();
        for (a, d) in self.router.plan(ev, app, last, save) {
            self.plan.push(a);
            self.plan.push(d as u32);
        }
        (self.plan.len() / 2) as u32
    }
    pub fn plan_ptr(&self) -> *const u32 {
        self.plan.as_ptr()
    }
    pub fn cache_class(path: &str, query: &str) -> u8 {
        n0_scene::launcher::cache_class(path, query)
    }
}
#[wasm_bindgen]
pub struct N0Springs {
    s: n0_scene::launcher::Springs,
}
#[wasm_bindgen]
impl N0Springs {
    #[wasm_bindgen(constructor)]
    pub fn new(n: u32, response: f32) -> N0Springs {
        N0Springs {
            s: n0_scene::launcher::Springs::new(n.min(256) as usize, response),
        }
    }
    pub fn set_target(&mut self, i: u32, t: f32) {
        self.s.set_target(i as usize, t)
    }
    pub fn snap(&mut self, i: u32, t: f32) {
        self.s.snap(i as usize, t)
    }
    /// Returns true while anything is still moving.
    pub fn step(&mut self, dt: f32) -> bool {
        self.s.step(dt)
    }
    pub fn values_ptr(&self) -> *const f32 {
        self.s.values().as_ptr()
    }
    pub fn len(&self) -> u32 {
        self.s.len() as u32
    }
    pub fn is_empty(&self) -> bool {
        self.s.is_empty()
    }
}
#[wasm_bindgen]
pub struct N0RoomAnim {
    a: n0_scene::launcher::RoomAnim,
}
#[wasm_bindgen]
impl N0RoomAnim {
    #[wasm_bindgen(constructor)]
    pub fn new(phase: &[f32], speed: &[f32]) -> N0RoomAnim {
        N0RoomAnim {
            a: n0_scene::launcher::RoomAnim::new(phase, speed),
        }
    }
    pub fn set_targets(&mut self, blinds_up: bool, drawer_open: bool, kb_up: bool) {
        self.a.set_targets(blinds_up, drawer_open, kb_up)
    }
    pub fn step(&mut self, t: f32, dt: f32) {
        self.a.step(t, dt)
    }
    pub fn out_ptr(&self) -> *const f32 {
        self.a.out().as_ptr()
    }
    pub fn out_len(&self) -> u32 {
        self.a.out().len() as u32
    }
}
impl Default for N0Engine {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(feature = "gpu")]
mod gpu_api {
    use super::*;
    use n0_render::{thermal::ThermalErosion, Gpu};
    /// WebGPU device plus the kernels built on it. Created once; every `erode` reuses the pipeline.
    #[wasm_bindgen]
    pub struct N0Gpu {
        gpu: Gpu,
        thermal: ThermalErosion,
    }
    #[wasm_bindgen]
    impl N0Gpu {
        pub async fn create() -> Result<N0Gpu, JsError> {
            let gpu = Gpu::new().await.map_err(|e| JsError::new(&e))?;
            let thermal = ThermalErosion::new(&gpu);
            Ok(N0Gpu { gpu, thermal })
        }
        pub fn caps_json(&self) -> String {
            self.gpu.caps.to_json()
        }
        /// Thermal erosion on the GPU. Takes and returns the whole height field (one upload, one readback). `last_gpu_ms` is -1 without timestamp queries.
        pub async fn erode(
            &self,
            mut h: Vec<f32>,
            iterations: u32,
            talus: f32,
        ) -> Result<Vec<f32>, JsError> {
            let t = self
                .thermal
                .run(&self.gpu, &mut h, iterations.min(2000), talus)
                .await
                .map_err(|e| JsError::new(&e))?;
            LAST_GPU_MS.with(|c| c.set(t.gpu_ms.unwrap_or(-1.0)));
            Ok(h)
        }
        pub fn last_gpu_ms(&self) -> f64 {
            LAST_GPU_MS.with(|c| c.get())
        }
    }
    /// The Rust WebGPU scene view on a canvas (terrain, sea, grass). One `render` call per frame.
    #[wasm_bindgen]
    pub struct N0View {
        v: n0_render::View,
    }
    #[wasm_bindgen]
    impl N0View {
        pub async fn create(canvas: web_sys::HtmlCanvasElement) -> Result<N0View, JsError> {
            let (w, h) = (canvas.width(), canvas.height());
            let v = n0_render::View::new(wgpu::SurfaceTarget::Canvas(canvas), w, h)
                .await
                .map_err(|e| JsError::new(&e))?;
            Ok(N0View { v })
        }
        pub fn adapter(&self) -> String {
            self.v.adapter_info.clone()
        }
        pub fn resize(&mut self, w: u32, h: u32) {
            self.v.resize(w, h)
        }
        pub fn upload_heights(&self, h: &[f32]) {
            self.v.upload_heights(h)
        }
        pub fn upload_paint(&self, p: &[u8]) {
            self.v.upload_paint(p)
        }
        pub fn upload_grass(&mut self, mats: &[f32], cols: &[f32], count: u32) {
            self.v.upload_grass(mats, cols, count as usize)
        }
        pub fn render(
            &mut self,
            vp: &[f32],
            x: f32,
            y: f32,
            z: f32,
            time: f32,
            water: f32,
        ) -> Result<(), JsError> {
            self.v
                .render(vp, [x, y, z], time, water)
                .map_err(|e| JsError::new(&e))
        }
        /// [draw calls, triangles, gpu ms (-1 until measured), frames]
        pub fn stats_into(&self, out: &mut [f64]) {
            let s = self.v.stats();
            for (o, x) in out.iter_mut().zip([
                s.draw_calls as f64,
                s.triangles as f64,
                s.gpu_ms,
                s.frames as f64,
            ]) {
                *o = x;
            }
        }
    }
    /// The full-scene Rust renderer (Phase 2). The host mirrors its scene into the mesh arena once per mesh and sends
    /// instances, draws and lights once per frame; `render` draws everything.
    #[wasm_bindgen]
    pub struct N0Frame {
        r: n0_render::Renderer,
    }
    #[wasm_bindgen]
    impl N0Frame {
        pub async fn create(canvas: web_sys::HtmlCanvasElement) -> Result<N0Frame, JsError> {
            let (w, h) = (canvas.width(), canvas.height());
            let r = n0_render::Renderer::new(wgpu::SurfaceTarget::Canvas(canvas), w, h)
                .await
                .map_err(|e| JsError::new(&e))?;
            Ok(N0Frame { r })
        }
        pub fn adapter(&self) -> String {
            self.r.adapter_info.clone()
        }
        pub fn resize(&mut self, w: u32, h: u32) {
            self.r.resize(w, h)
        }
        pub fn mesh_add(&mut self, verts: &[f32], idx: &[u32]) -> Result<u32, JsError> {
            self.r.mesh_add(verts, idx).map_err(|e| JsError::new(&e))
        }
        pub fn mesh_update(&mut self, id: u32, verts: &[f32]) -> Result<(), JsError> {
            self.r.mesh_update(id, verts).map_err(|e| JsError::new(&e))
        }
        /// Texture coordinates (2 floats per vertex) for a mesh.
        pub fn mesh_set_uv(&mut self, id: u32, uv: &[f32]) -> Result<(), JsError> {
            self.r.mesh_set_uv(id, uv).map_err(|e| JsError::new(&e))
        }
        /// Upload one 512x512 RGBA8 (sRGB) atlas layer; an instance with kind = 4 + layer samples it.
        pub fn tex_set(&mut self, layer: u32, rgba: &[u8]) -> Result<(), JsError> {
            self.r.tex_set(layer, rgba).map_err(|e| JsError::new(&e))
        }
        /// Upload one 512x512 RGBA8 (linear) data layer: tangent-space normal map, ORM, or a packed detail set (R albedo luminance, G roughness, B height).
        pub fn tex_set_data(&mut self, layer: u32, rgba: &[u8]) -> Result<(), JsError> {
            self.r
                .tex_set_data(layer, rgba)
                .map_err(|e| JsError::new(&e))
        }
        /// Skin data for a mesh: 8 floats per vertex (4 joint indices, 4 weights).
        pub fn mesh_set_skin(&mut self, id: u32, skin: &[f32]) -> Result<(), JsError> {
            self.r.mesh_set_skin(id, skin).map_err(|e| JsError::new(&e))
        }
        /// Joint palette for this frame: 16 floats per joint, instances index it with their tex1.w.
        pub fn set_palette(&mut self, mats: &[f32]) -> Result<(), JsError> {
            self.r.set_palette(mats).map_err(|e| JsError::new(&e))
        }
        pub fn atlas_layers() -> u32 {
            n0_render::frame::ATLAS_LAYERS
        }
        pub fn data_layers() -> u32 {
            n0_render::frame::DATA_LAYERS
        }
        pub fn mesh_free(&mut self, id: u32) {
            self.r.mesh_free(id)
        }
        pub fn set_frame(
            &mut self,
            inst: &[f32],
            draws: &[u32],
            lights: &[f32],
        ) -> Result<(), JsError> {
            self.r
                .set_frame(inst, draws, lights)
                .map_err(|e| JsError::new(&e))
        }
        pub fn render(&mut self, params: &[f32]) -> Result<(), JsError> {
            self.r.render(params).map_err(|e| JsError::new(&e))
        }
        /// [draw calls, triangles, gpu ms (-1 until measured), frames, meshes, vertices, instances, lights]
        pub fn stats_into(&self, out: &mut [f64]) {
            let s = self.r.stats();
            for (o, x) in out.iter_mut().zip([
                s.draw_calls as f64,
                s.triangles as f64,
                s.gpu_ms,
                s.frames as f64,
                s.meshes as f64,
                s.vertices as f64,
                s.instances as f64,
                s.lights as f64,
            ]) {
                *o = x;
            }
        }
    }
    thread_local! { static LAST_GPU_MS: std::cell::Cell<f64> = const { std::cell::Cell::new(-1.0) }; }
}

/// Height-map displacement of a mesh in one call (full buffers in, full buffers out; stateless, safe to run in a worker).
/// Returns `[positions..., normals...]`, 3 floats per vertex each. See `n0_scene::displace`.
#[allow(clippy::too_many_arguments)]
#[wasm_bindgen]
pub fn displace_mesh(
    pos: &[f32],
    dir: &[f32],
    uv: &[f32],
    idx: &[u32],
    map: &[f32],
    w: u32,
    h: u32,
    amount: f32,
) -> Result<Vec<f32>, JsError> {
    let mut out = vec![0.0f32; pos.len() * 2];
    let (p, n) = out.split_at_mut(pos.len());
    n0_scene::displace::displace(pos, dir, uv, idx, map, w as usize, h as usize, amount, p, n)
        .map_err(|e| JsError::new(e.message()))?;
    Ok(out)
}
