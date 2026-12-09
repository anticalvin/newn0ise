use crate::clock::Clock;
use crate::command;
use crate::error::EngineError;
use crate::stats::{FrameStats, Summary};
use glam::Mat4;
use n0_assets::{delta, ByteStore};
use n0_scene::scene::Scene;
use n0_scene::terrain::{self, Preset, PN, W};
use n0_scene::{erosion, scatter};

pub const CMD_WORDS: usize = 16384;
pub const EVENT_WORDS: usize = 3072;
pub const GRASS_MAX: usize = 9000;
pub const VISIBLE_MAX: usize = 4096;

/// Owns the scene, clock, statistics and every reusable buffer. Buffers are allocated once here; kernels write into them and
/// JS reads them through typed-array views over WebAssembly memory, so steady state does not allocate or copy per call.
pub struct Engine {
    pub clock: Clock,
    pub stats: FrameStats,
    pub scene: Scene,
    pub assets: ByteStore,
    pub cmd: Vec<u32>,
    pub events: Vec<u32>,
    pub terrain_h: Vec<f32>,
    pub terrain_paint: Vec<u8>,
    erode_scratch: Vec<f32>,
    pub grass_mats: Vec<f32>,
    pub grass_cols: Vec<f32>,
    pub visible: Vec<f32>,
    pub sdf_out: Vec<f32>,
    pub mesh_p: Vec<f32>,
    pub mesh_t: Vec<u32>,
    pub last_error: Option<EngineError>,
}

impl Default for Engine {
    fn default() -> Self {
        Self::new()
    }
}

impl Engine {
    pub fn new() -> Self {
        Self {
            clock: Clock::new(60.0),
            stats: FrameStats::default(),
            scene: Scene::new(),
            assets: ByteStore::new(),
            cmd: vec![0; CMD_WORDS],
            events: Vec::with_capacity(EVENT_WORDS),
            terrain_h: vec![0.0; W * W],
            terrain_paint: vec![0; PN * PN * 4],
            erode_scratch: vec![0.0; W * W],
            grass_mats: vec![0.0; GRASS_MAX * 16],
            grass_cols: vec![0.0; GRASS_MAX * 3],
            visible: vec![0.0; VISIBLE_MAX * 16],
            sdf_out: Vec::new(),
            mesh_p: Vec::new(),
            mesh_t: Vec::new(),
            last_error: None,
        }
    }
    fn fail<T>(&mut self, e: EngineError) -> Result<T, EngineError> {
        self.last_error = Some(e.clone());
        Err(e)
    }

    /// One call per rendered frame: records the frame time and returns `(dt seconds, fixed steps, alpha)`.
    pub fn frame(&mut self, raw_ms: f64) -> (f64, u32, f64) {
        if raw_ms.is_finite() && raw_ms > 0.0 {
            self.stats.push(raw_ms);
        }
        self.clock.advance(raw_ms / 1000.0)
    }
    pub fn summary(&mut self) -> Summary {
        self.stats.summary()
    }

    pub fn terrain_generate(&mut self, seed: i32, preset: u8) -> Result<(), EngineError> {
        let Some(p) = Preset::from_u8(preset) else {
            return self.fail(EngineError::BadArgument("terrain preset"));
        };
        terrain::generate(seed, p, &mut self.terrain_h);
        let h = std::mem::take(&mut self.terrain_h);
        terrain::biome_paint(p, &h, &mut self.terrain_paint);
        self.terrain_h = h;
        Ok(())
    }
    /// Thermal erosion of `h` in place (CPU path; the GPU path lives in `n0-render`).
    pub fn erode(&mut self, h: &mut [f32], iterations: u32, talus: f32) -> Result<(), EngineError> {
        if h.len() != W * W {
            return self.fail(EngineError::BufferTooSmall {
                need: W * W,
                have: h.len(),
            });
        }
        if !(talus.is_finite() && talus > 0.0) {
            return self.fail(EngineError::BadArgument("talus"));
        }
        erosion::thermal(h, &mut self.erode_scratch, iterations.min(2000), talus);
        Ok(())
    }
    pub fn scatter_grass(
        &mut self,
        seed: i32,
        blank: bool,
        h: &[f32],
        paint: &[u8],
        max: usize,
    ) -> Result<usize, EngineError> {
        if h.len() != W * W {
            return self.fail(EngineError::BufferTooSmall {
                need: W * W,
                have: h.len(),
            });
        }
        if paint.len() != PN * PN * 4 {
            return self.fail(EngineError::BufferTooSmall {
                need: PN * PN * 4,
                have: paint.len(),
            });
        }
        Ok(scatter::scatter_grass(
            seed,
            blank,
            h,
            paint,
            max.min(GRASS_MAX),
            &mut self.grass_mats,
            &mut self.grass_cols,
        ))
    }
    pub fn delta_encode(&self, h: &[f32], base: &[f32]) -> Result<Vec<u8>, EngineError> {
        if h.len() != base.len() {
            return Err(EngineError::BadArgument("length mismatch"));
        }
        Ok(delta::encode(h, base, 1e-3))
    }
    pub fn delta_apply(&mut self, bytes: &[u8], h: &mut [f32]) -> Result<usize, EngineError> {
        match delta::apply(bytes, h) {
            Some(n) => Ok(n),
            None => self.fail(EngineError::Decode("height delta is malformed".into())),
        }
    }

    /// Surface-nets core of a single-chunk SDF bake into `mesh_p` / `mesh_t`. Returns the vertex count, or None past the vertex limit.
    #[allow(clippy::too_many_arguments)]
    pub fn sdf_mesh(
        &mut self,
        nodes: &[f64],
        o: [f64; 3],
        n: [usize; 3],
        h: f64,
        lp: f64,
        sharp: bool,
        refine: u32,
        max_verts: usize,
    ) -> Option<(usize, u64)> {
        let r = n0_scene::sdfmesh::core(nodes, o, n, h, lp, sharp, refine, max_verts)?;
        let nv = r.p.len() / 3;
        self.mesh_p = r.p;
        self.mesh_t = r.tris;
        Some((nv, r.evals))
    }
    /// Mesh to SDF grid into `sdf_out` (resized, reused between calls). See `n0_scene::sdfgrid`.
    pub fn sdf_grid(
        &mut self,
        pos: &[f32],
        idx: &[u32],
        min: [f64; 3],
        cell: f64,
        dims: [usize; 3],
        watertight: bool,
        shell: f64,
    ) -> Result<usize, EngineError> {
        let total = dims[0].saturating_mul(dims[1]).saturating_mul(dims[2]);
        if total == 0 || total > 16_000_000 {
            return self.fail(EngineError::BadArgument("grid size"));
        }
        self.sdf_out.resize(total, 0.0);
        match n0_scene::sdfgrid::grid(
            pos,
            idx,
            min,
            cell,
            dims,
            watertight,
            shell,
            &mut self.sdf_out,
        ) {
            Ok(()) => Ok(total),
            Err(m) => self.fail(EngineError::Decode(m)),
        }
    }
    /// Execute the first `words` words of the command buffer, then recompute world matrices once.
    pub fn flush_commands(&mut self, words: usize) -> Result<usize, EngineError> {
        if words > self.cmd.len() {
            return self.fail(EngineError::BufferTooSmall {
                need: words,
                have: self.cmd.len(),
            });
        }
        self.events.clear();
        let r = command::execute(&self.cmd[..words], &mut self.scene, &mut self.events);
        self.scene.update_world();
        match r {
            Ok(n) => Ok(n),
            Err(e) => self.fail(e),
        }
    }
    pub fn cull(&mut self, view_proj: &[f32]) -> Result<usize, EngineError> {
        if view_proj.len() != 16 {
            return self.fail(EngineError::BadArgument("view_proj needs 16 floats"));
        }
        self.scene.update_world();
        Ok(self
            .scene
            .cull_into(&Mat4::from_cols_slice(view_proj), &mut self.visible))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn terrain_and_grass_pipeline() {
        let mut e = Engine::new();
        e.terrain_generate(101, 4).unwrap(); // highlands: has paint
        assert!(e.terrain_paint.iter().any(|v| *v > 0));
        let (h, p) = (e.terrain_h.clone(), e.terrain_paint.clone());
        let n = e.scatter_grass(101, false, &h, &p, 9000).unwrap();
        assert!(n > 100 && n <= 9000);
        assert_eq!(
            e.terrain_generate(1, 99),
            Err(EngineError::BadArgument("terrain preset"))
        );
        assert!(e.last_error.is_some());
    }
    #[test]
    fn bad_commands_recover() {
        let mut e = Engine::new();
        e.cmd[0] = 77;
        assert!(e.flush_commands(1).is_err());
        e.cmd[0] = 1;
        e.cmd[1] = 0xdead;
        assert_eq!(e.flush_commands(2).unwrap(), 1);
    }
}
