//! n0ise offline renderer.
//!
//! A dependency-free progressive path tracer, compiled to WebAssembly. It draws the 3D page's Render button and every
//! `n0 film` shot (src/film), in the browser and in Node.
//! - meshes placed any number of times (a forest is one tree and a list of matrices), two-level binned-SAH tree
//! - metal / rough / coated / glass / leaf materials, image textures, and procedural surfaces with bump (material.rs)
//! - physical sky with clouds, stars and moon (sky.rs), height fog with light shafts
//! - sun, soft lamps and glowing meshes sampled directly, with resampling so hundreds of lamps stay clean
//! - thin-lens focus, motion blur, Owen-scrambled Sobol samples, per-tile early stop
//! - impossible light: shadows and mirrors with their own bodies, a clock per pixel, printed sunlight (impossible.rs)
//! - a noise-steered denoiser that keeps textures sharp, bloom, AgX or ACES, grading (post.rs)
//!
//! The scene arrives as flat typed arrays so JavaScript copies each buffer once.

mod bake;
mod bsdf;
mod bvh;
mod impossible;
#[cfg(not(target_arch = "wasm32"))]
pub mod lightmap;
mod material;
mod math;
mod post;
mod sampler;
mod sky;
mod wide;

use bsdf::*;
use bvh::*;
use impossible::*;
use material::*;
use math::*;
use sampler::Rng;
use sky::Sky;
use std::f32::consts::PI;
use wasm_bindgen::prelude::*;
use wide::*;

struct Hit {
    t: f32,
    u: f32,
    w: f32,
    tri: usize,
    inst: usize,
}

struct Mesh {
    root: Link,
    empty: bool,
    lo: V,
    hi: V,
    tris: usize,
    lamps: Vec<u32>,
}

struct Inst {
    mesh: u32,
    m: M34,
    inv: M34,
    id: bool,
    scale: f32,
    tint: V,
    seed: f32,
    /// world movement while the shutter is open
    vel: V,
    moving: bool,
    /// which rays may meet this copy, and its group; see impossible.rs
    rays: u32,
    /// turning: axis times radians per shutter, around `pivot`
    spin: V,
    pivot: V,
    turning: bool,
}

#[derive(Clone, Copy)]
struct Light {
    pos: V,
    rad: V,
    axis: V,
    cos_o: f32,
    cos_i: f32,
    radius: f32,
}

/// A glowing triangle in world space.
struct Glow {
    a: V,
    e1: V,
    e2: V,
    n: V,
    area: f32,
    emit: V,
}

/// Which lamps matter where: a flat grid over the scene, each cell with its strongest few.
#[derive(Default)]
struct LightGrid {
    lo: (f32, f32),
    k: (f32, f32),
    cells: Vec<u32>,
    len: Vec<u8>,
}
const GRID: usize = 40;
const PER: usize = 12;

#[derive(Clone, Copy)]
struct Fog {
    density: f32,
    fall: f32,
    base: f32,
    g: f32,
    tint: V,
    far: f32,
}

/// Floats per pixel in `band_data`: light, colour, normal, depth, light squared, fog light, sample count.
const BAND: usize = 15;
const NO_ROW: u32 = u32::MAX;

#[wasm_bindgen]
pub struct Tracer {
    w: usize,
    h: usize,
    // geometry of every mesh, in leaf order
    p: Vec<V>,
    n: Vec<V>,
    tm: Vec<u32>,
    tc: Vec<V>,
    uv: Vec<[f32; 2]>,
    nodes: Vec<Wide>,
    meshes: Vec<Mesh>,
    insts: Vec<Inst>,
    top: Vec<Wide>,
    top_root: Link,
    order: Vec<u32>,
    mats: Vec<Mat>,
    texs: Vec<Tex>,
    has_cut: bool,
    // light
    sky: Sky,
    lights: Vec<Light>,
    glows: Vec<Glow>,
    cdf: Vec<f32>,
    grid: LightGrid,
    fog: Option<Fog>,
    wet: f32,
    lit: f32,
    time: f32,
    clamp: f32,
    odd: Odd,
    // camera
    cam_pos: V,
    cam_r: V,
    cam_u: V,
    cam_f: V,
    cam_move: Option<(V, V)>,
    tan_half: f32,
    aperture: f32,
    focus: f32,
    // accumulation
    acc: Vec<V>,
    alb: Vec<V>,
    nrm: Vec<V>,
    dep: Vec<f32>,
    sq: Vec<f32>,
    vol: Vec<V>,
    cnt: Vec<f32>,
    calm: Vec<bool>,
    /// Where each picture row is kept; NO_ROW when this tracer does not draw it.
    slot: Vec<u32>,
    calm_at: f32,
    spp: u32,
    frame: u32,
    max_bounces: u32,
}

#[wasm_bindgen]
impl Tracer {
    #[wasm_bindgen(constructor)]
    pub fn new(width: u32, height: u32) -> Tracer {
        let w = width.max(1) as usize;
        let h = height.max(1) as usize;
        Tracer {
            w,
            h,
            p: vec![],
            n: vec![],
            tm: vec![],
            tc: vec![],
            uv: vec![],
            nodes: vec![],
            meshes: vec![],
            insts: vec![],
            top: vec![],
            top_root: Link::default(),
            order: vec![],
            mats: vec![Mat::default()],
            texs: vec![],
            has_cut: false,
            sky: Sky::new(),
            lights: vec![],
            glows: vec![],
            cdf: vec![],
            grid: LightGrid::default(),
            fog: None,
            wet: 0.0,
            lit: 0.3,
            time: 0.0,
            clamp: 24.0,
            odd: Odd::default(),
            cam_pos: v(0.0, 1.0, 4.0),
            cam_r: v(1.0, 0.0, 0.0),
            cam_u: v(0.0, 1.0, 0.0),
            cam_f: v(0.0, 0.0, -1.0),
            cam_move: None,
            tan_half: (20.0f32).to_radians().tan(),
            aperture: 0.0,
            focus: 4.0,
            acc: vec![ZERO; w * h],
            alb: vec![ZERO; w * h],
            nrm: vec![ZERO; w * h],
            dep: vec![0.0; w * h],
            sq: vec![0.0; w * h],
            vol: vec![ZERO; w * h],
            cnt: vec![0.0; w * h],
            calm: vec![false; w.div_ceil(8) * h.div_ceil(8)],
            slot: (0..h as u32).collect(),
            calm_at: 0.0,
            spp: 0,
            frame: 0,
            max_bounces: 6,
        }
    }

    /// One mesh, one copy, short materials: what the 3D page and older callers send.
    /// `pos` and `nrm` hold 9 floats per triangle (three vertices, xyz). `tri_mat` has one index per triangle.
    /// `mats` has 12 floats per material: albedo rgb, metallic, roughness, emissive rgb, transmission, clearcoat, ior, (spare).
    pub fn set_scene(
        &mut self,
        pos: &[f32],
        nrm: &[f32],
        tri_mat: &[u32],
        mats: &[f32],
        tri_col: &[f32],
    ) {
        self.clear();
        self.mats = mats.chunks_exact(12).map(Mat::short).collect();
        self.add_mesh(pos, nrm, &[], tri_col, tri_mat);
        self.add_instances(
            0,
            &[1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0],
            &[],
            &[],
        );
        self.commit();
    }

    /// Forget meshes, copies, materials and textures.
    pub fn clear(&mut self) {
        self.p.clear();
        self.n.clear();
        self.tm.clear();
        self.tc.clear();
        self.uv.clear();
        self.nodes.clear();
        self.meshes.clear();
        self.insts.clear();
        self.texs.clear();
        self.mats.clear();
        self.odd = Odd::default();
    }

    /// Forget the copies but keep the meshes and their trees, for the next frame of a movie. Add copies again, then `commit`.
    pub fn clear_instances(&mut self) {
        self.insts.clear();
        self.odd.next_rays = ALL;
        self.odd.last = 0;
    }

    /// Which rays meet the copies added from now on: camera 1, mirror 2, shadow 4, bounce 8, plus 16 times a group number.
    /// Copies of one group that differ in these bits never shade or reflect each other, so a body can own a foreign shadow.
    /// 15 is the ordinary world. `clear` and `clear_instances` go back to it.
    pub fn set_rays(&mut self, bits: u32) {
        self.odd.next_rays = bits;
    }

    /// Turning for the copies of the last `add_instances`: 6 floats each, axis times radians per shutter, then the point it turns around.
    pub fn set_spin(&mut self, s: &[f32]) {
        let from = self.odd.last;
        for (i, c) in self.insts[from..].iter_mut().zip(s.chunks_exact(6)) {
            i.spin = v(c[0], c[1], c[2]);
            i.pivot = v(c[3], c[4], c[5]);
            i.turning = i.spin.len() > 1e-6;
            if i.turning {
                i.moving = true;
                i.id = false;
            }
        }
    }

    /// Every pixel looks at its own moment. `c`: kind (0 off, 1 rows, 2 columns, 3 rings, 4 around the middle, 5 the painted map), turns
    /// (0 is one straight sweep), phase in turns, amount in shutters, and how much ordinary motion blur stays (1 is all of it).
    /// Call before `commit`.
    pub fn set_clock(&mut self, c: &[f32]) {
        self.odd.clock = (c.len() >= 5 && c[0] >= 1.0).then(|| Clock {
            kind: c[0] as u32,
            turns: c[1],
            phase: c[2],
            amount: c[3],
            blur: c[4].clamp(0.0, 1.0),
        });
        self.reset();
    }

    /// Painted time for clock kind 5: one number per cell, 0 is the earliest moment and 1 the latest, rows top to bottom.
    pub fn set_clock_map(&mut self, w: u32, h: u32, d: &[f32]) {
        if w > 0 && h > 0 && d.len() >= (w * h) as usize {
            self.odd.map = Some((w as usize, h as usize, d[..(w * h) as usize].to_vec()));
            self.reset();
        }
    }

    /// Mirrors and shadows live at another moment than the body, in shutters: below 0 is the past. Call before `commit`.
    pub fn set_delay(&mut self, mirror: f32, shadow: f32) {
        self.odd.mirror = mirror;
        self.odd.shadow = shadow;
        self.reset();
    }

    /// Sunlight lands as print dots this many metres apart (0 turns it off). The light a surface gets on average stays the same.
    pub fn set_light_screen(&mut self, metres: f32) {
        self.odd.screen = metres.max(0.0);
        self.reset();
    }

    /// `mats`: 32 floats per material, see src/film/materials.js.
    pub fn set_materials(&mut self, mats: &[f32]) {
        self.mats = mats.chunks_exact(STRIDE).map(Mat::long).collect();
    }

    /// 8-bit RGBA, rows top to bottom. `srgb` for colour pictures, not for normal or roughness maps. Returns its slot.
    pub fn add_texture(&mut self, w: u32, h: u32, rgba: &[u8], srgb: bool) -> i32 {
        let (w, h) = (w as usize, h as usize);
        if w == 0 || h == 0 || rgba.len() < w * h * 4 {
            return -1;
        }
        self.texs.push(Tex {
            w,
            h,
            d: rgba[..w * h * 4].to_vec(),
            srgb,
        });
        self.texs.len() as i32 - 1
    }

    /// Triangles in the mesh's own space, three corners each: `pos` 9 floats, `nrm` 9 or empty, `uv` 6 or empty,
    /// `col` 9 or empty (a tint), `tri_mat` one material index per triangle. Returns the mesh number.
    pub fn add_mesh(
        &mut self,
        pos: &[f32],
        nrm: &[f32],
        uv: &[f32],
        col: &[f32],
        tri_mat: &[u32],
    ) -> u32 {
        let nt = pos.len() / 9;
        let at = |a: &[f32], i: usize| v(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
        let tri0 = self.p.len() / 3;
        let mut root = Link::default();
        let mut order: Vec<u32> = (0..nt as u32).collect();
        let mut cent = Vec::with_capacity(nt);
        let mut bounds = Vec::with_capacity(nt);
        let (mut lo, mut hi) = (ONE * f32::MAX, ONE * f32::MIN);
        for i in 0..nt {
            let (a, b, c) = (at(pos, i * 3), at(pos, i * 3 + 1), at(pos, i * 3 + 2));
            let (l, h) = (a.vmin(b).vmin(c), a.vmax(b).vmax(c));
            cent.push((a + b + c) * (1.0 / 3.0));
            bounds.push((l, h));
            lo = lo.vmin(l);
            hi = hi.vmax(h);
        }
        if nt > 0 {
            let mut nodes = Vec::with_capacity(nt);
            build(&mut nodes, &mut order, 0, nt, &cent, &bounds);
            root = widen(&nodes, &mut self.nodes, tri0 as u32);
        }
        let nm = self.mats.len().max(1) as u32;
        let mut lamps = vec![];
        for (slot, &o) in order.iter().enumerate() {
            let o = o as usize;
            let (a, b, c) = (at(pos, o * 3), at(pos, o * 3 + 1), at(pos, o * 3 + 2));
            self.p.extend_from_slice(&[a, b, c]);
            let mut q = [ZERO; 3];
            if nrm.len() >= (o + 1) * 9 {
                for (k, x) in q.iter_mut().enumerate() {
                    *x = at(nrm, o * 3 + k);
                    *x = if x.len() > 0.5 { x.norm() } else { ZERO };
                }
            }
            if q[0].len() < 0.5 || q[1].len() < 0.5 || q[2].len() < 0.5 {
                q = [(b - a).cross(c - a).norm(); 3];
            }
            self.n.extend_from_slice(&q);
            let m = tri_mat.get(o).copied().unwrap_or(0).min(nm - 1);
            self.tm.push(m);
            if self.mats.get(m as usize).is_some_and(|m| m.is_lamp()) {
                lamps.push((tri0 + slot) as u32);
            }
            // tints and texture positions are kept for the whole scene as soon as one mesh has them
            if col.len() >= nt * 9 {
                self.tc.resize(self.p.len() - 3, ONE);
                self.tc.extend_from_slice(&[
                    at(col, o * 3),
                    at(col, o * 3 + 1),
                    at(col, o * 3 + 2),
                ]);
            } else if !self.tc.is_empty() {
                self.tc.resize(self.p.len(), ONE);
            }
            if uv.len() >= nt * 6 {
                self.uv.resize(self.p.len() - 3, [0.0; 2]);
                for k in 0..3 {
                    self.uv.push([uv[o * 6 + k * 2], uv[o * 6 + k * 2 + 1]]);
                }
            } else if !self.uv.is_empty() {
                self.uv.resize(self.p.len(), [0.0; 2]);
            }
        }
        self.meshes.push(Mesh {
            root,
            empty: nt == 0,
            lo,
            hi,
            tris: nt,
            lamps,
        });
        self.meshes.len() as u32 - 1
    }

    /// Places copies of a mesh: 12 floats each (x axis, y axis, z axis, position). `look`: 4 floats per copy (tint rgb, a number
    /// 0..1 that varies patterns) or empty. `vel`: 3 floats per copy, how far it moves while the shutter is open, or empty.
    pub fn add_instances(&mut self, mesh: u32, m: &[f32], look: &[f32], vel: &[f32]) {
        self.odd.last = self.insts.len();
        if mesh as usize >= self.meshes.len() || self.meshes[mesh as usize].empty {
            return;
        }
        for (i, c) in m.chunks_exact(12).enumerate() {
            let mt = M34::from_cols(c);
            let inv = mt.inverse();
            let id = c == [1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0];
            let l = look.get(i * 4..i * 4 + 4);
            let q = vel
                .get(i * 3..i * 3 + 3)
                .map_or(ZERO, |q| v(q[0], q[1], q[2]));
            self.insts.push(Inst {
                mesh,
                m: mt,
                inv,
                id,
                scale: (v(c[0], c[1], c[2]).len()
                    + v(c[3], c[4], c[5]).len()
                    + v(c[6], c[7], c[8]).len())
                    / 3.0,
                tint: l.map_or(ONE, |l| v(l[0], l[1], l[2])),
                seed: l.map_or(0.0, |l| l[3]),
                vel: q,
                moving: q.len() > 1e-6,
                rays: self.odd.next_rays,
                spin: ZERO,
                pivot: ZERO,
                turning: false,
            });
        }
    }

    /// Call after the last mesh, copy, material and light: builds the tree over the copies and the lamp list.
    pub fn commit(&mut self) {
        if self.mats.is_empty() {
            self.mats.push(Mat::default());
        }
        for m in self.mats.iter_mut() {
            for t in m.tex.iter_mut() {
                if *t >= self.texs.len() as i32 {
                    *t = -1;
                }
            }
        }
        self.has_cut = self.mats.iter().any(|m| m.cut > 0.0 && m.tex[0] >= 0);
        let mut cent = vec![];
        let mut bounds = vec![];
        let reach = self.odd.reach();
        for i in &self.insts {
            let me = &self.meshes[i.mesh as usize];
            let (mut lo, mut hi) = (ONE * f32::MAX, ONE * f32::MIN);
            for k in 0..8 {
                let c = v(
                    if k & 1 == 0 { me.lo.x } else { me.hi.x },
                    if k & 2 == 0 { me.lo.y } else { me.hi.y },
                    if k & 4 == 0 { me.lo.z } else { me.hi.z },
                );
                let q = i.m.point(c);
                lo = lo.vmin(q);
                hi = hi.vmax(q);
            }
            if i.moving {
                if i.turning {
                    // wherever it turns, it stays inside this ball
                    let far = |a: f32, b: f32, c: f32| (a - c).abs().max((b - c).abs());
                    let r = v(
                        far(lo.x, hi.x, i.pivot.x),
                        far(lo.y, hi.y, i.pivot.y),
                        far(lo.z, hi.z, i.pivot.z),
                    )
                    .len();
                    (lo, hi) = (i.pivot - ONE * r, i.pivot + ONE * r);
                }
                let h = i.vel * reach;
                (lo, hi) = (lo.vmin(lo + h).vmin(lo - h), hi.vmax(hi + h).vmax(hi - h));
            }
            cent.push((lo + hi) * 0.5);
            bounds.push((lo, hi));
        }
        self.order = (0..self.insts.len() as u32).collect();
        self.top.clear();
        if !self.insts.is_empty() {
            let n = self.insts.len();
            let mut nodes = Vec::with_capacity(n);
            build(&mut nodes, &mut self.order, 0, n, &cent, &bounds);
            self.top_root = widen(&nodes, &mut self.top, 0);
        }
        self.glows.clear();
        for i in self.insts.iter().filter(|i| i.rays & BOUNCE != 0) {
            for &t in &self.meshes[i.mesh as usize].lamps {
                let t = t as usize;
                let (a, b, c) = (
                    i.m.point(self.p[t * 3]),
                    i.m.point(self.p[t * 3 + 1]),
                    i.m.point(self.p[t * 3 + 2]),
                );
                let (e1, e2) = (b - a, c - a);
                let x = e1.cross(e2);
                let area = x.len() * 0.5;
                if area > 1e-9 && self.glows.len() < 60_000 {
                    let m = &self.mats[self.tm[t] as usize];
                    self.glows.push(Glow {
                        a,
                        e1,
                        e2,
                        n: x.norm(),
                        area,
                        emit: m.emit.mul(ONE.lerp(i.tint, m.tint)),
                    });
                }
            }
        }
        self.light_table();
        self.reset();
    }

    /// horizon rgb, zenith rgb, ground rgb, intensity, sun direction xyz (towards the sun), sun rgb (radiance), sun angular radius in degrees,
    /// and optionally a plain background rgb that only the camera sees.
    pub fn set_env(&mut self, e: &[f32]) {
        if e.len() < 16 {
            return;
        }
        let s = &mut self.sky;
        s.lut.clear();
        s.maps = None;
        s.plain = (e.len() > 19).then(|| v(e[17], e[18], e[19]));
        s.horizon = v(e[0], e[1], e[2]);
        s.zenith = v(e[3], e[4], e[5]);
        s.ground = v(e[6], e[7], e[8]);
        s.k = e[9];
        s.sun_dir = v(e[10], e[11], e[12]).norm();
        s.sun_col = v(e[13], e[14], e[15]);
        s.amb = (s.horizon + s.zenith) * (0.5 * s.k);
        let rad = if e.len() > 16 { e[16] } else { 1.0 };
        s.sun_cos = rad.clamp(0.05, 30.0).to_radians().cos();
        self.reset();
    }

    /// Surroundings as pictures, rgb floats, rows from up to down. Call after `set_env`, which still gives the sun and the background.
    pub fn set_env_map(&mut self, w: u32, h: u32, sharp: &[f32], sw: u32, sh: u32, soft: &[f32]) {
        let (w, h, sw, sh) = (w as usize, h as usize, sw as usize, sh as usize);
        if w * h == 0 || sw * sh == 0 || sharp.len() < w * h * 3 || soft.len() < sw * sh * 3 {
            return;
        }
        self.sky.maps = Some([
            sky::EnvMap::new(w, h, sharp),
            sky::EnvMap::new(sw, sh, soft),
        ]);
        self.reset();
    }

    /// A physical sky, 22 floats: sun direction xyz, sun power (20 is midday), haze 1..12, cloud cover 0..1, cloud size,
    /// cloud seed, night (1 makes the sun a moon), horizon glow rgb, ground rgb, sun radius in degrees, sky strength, tint rgb, stars, high cloud.
    pub fn set_atmosphere(&mut self, p: &[f32]) {
        if p.len() >= 22 {
            self.sky.atmosphere(p);
            self.reset();
        }
    }

    /// density per metre (0 turns fog off), how fast it thins with height, base height, forward scattering 0..0.95, tint rgb, reach in metres.
    pub fn set_fog(&mut self, f: &[f32]) {
        self.fog = (f.len() >= 8 && f[0] > 0.0).then(|| Fog {
            density: f[0],
            fall: f[1].max(1e-6),
            base: f[2],
            g: f[3].clamp(-0.9, 0.95),
            tint: v(f[4], f[5], f[6]),
            far: f[7].max(1.0),
        });
        self.reset();
    }

    /// rain 0..1, share of windows that are lit 0..1, seconds (moves water), brightest single sample allowed.
    pub fn set_weather(&mut self, wet: f32, lit: f32, time: f32, clamp: f32) {
        self.wet = wet.clamp(0.0, 1.0);
        self.lit = lit.clamp(0.0, 1.0);
        self.time = time;
        self.clamp = if clamp > 0.0 { clamp } else { 24.0 };
        self.reset();
    }

    /// 12 floats per light: position xyz, radiant intensity rgb, spot axis xyz (pointing away from the
    /// light), cos outer cone, cos inner cone (outer <= -1 means a point light), soft radius.
    pub fn set_lights(&mut self, l: &[f32]) {
        self.lights = l
            .chunks_exact(12)
            .take(4096)
            .map(|c| Light {
                pos: v(c[0], c[1], c[2]),
                rad: v(c[3], c[4], c[5]),
                axis: v(c[6], c[7], c[8]).norm(),
                cos_o: c[9],
                cos_i: c[10],
                radius: c[11].max(0.0),
            })
            .collect();
        self.light_table();
        self.reset();
    }

    /// position xyz, target xyz, up xyz, vertical fov (degrees), aperture radius, focus distance.
    pub fn set_camera(&mut self, c: &[f32]) {
        if c.len() < 12 {
            return;
        }
        self.cam_pos = v(c[0], c[1], c[2]);
        let tgt = v(c[3], c[4], c[5]);
        let up = v(c[6], c[7], c[8]);
        self.cam_f = (tgt - self.cam_pos).norm();
        let mut r = self.cam_f.cross(up);
        if r.len() < 1e-6 {
            r = v(1.0, 0.0, 0.0);
        }
        self.cam_r = r.norm();
        self.cam_u = self.cam_r.cross(self.cam_f).norm();
        self.tan_half = (c[9].clamp(1.0, 150.0).to_radians() * 0.5).tan();
        self.aperture = c[10].max(0.0);
        self.focus = if c[11] > 0.01 {
            c[11]
        } else {
            (tgt - self.cam_pos).len()
        };
        self.cam_move = None;
        self.reset();
    }

    /// Camera movement while the shutter is open: how far the position and the target travel. Call after `set_camera`.
    pub fn set_camera_motion(&mut self, d: &[f32]) {
        if d.len() >= 6 {
            let (a, b) = (v(d[0], d[1], d[2]), v(d[3], d[4], d[5]));
            self.cam_move = (a.len() + b.len() > 1e-6).then_some((a, b));
        }
    }

    pub fn set_max_bounces(&mut self, n: u32) {
        self.max_bounces = n.clamp(1, 24);
        self.reset();
    }
    /// A different number gives a different noise pattern; use the frame number in a movie.
    pub fn set_frame(&mut self, n: u32) {
        self.frame = n;
    }
    /// Stop sampling 8 x 8 tiles whose noise is below this share of their brightness (0.02 is clean, 0 never stops).
    pub fn set_stop(&mut self, noise: f32) {
        self.calm_at = noise.max(0.0);
    }

    pub fn width(&self) -> u32 {
        self.w as u32
    }
    pub fn height(&self) -> u32 {
        self.h as u32
    }
    pub fn samples(&self) -> u32 {
        self.spp
    }
    pub fn band_stride() -> u32 {
        BAND as u32
    }
    /// Triangles as seen: a mesh placed 100 times counts 100 times.
    pub fn triangles(&self) -> f64 {
        self.insts
            .iter()
            .map(|i| self.meshes[i.mesh as usize].tris as f64)
            .sum()
    }
    /// Share of the picture that already stopped, 0..1.
    pub fn calm_share(&self) -> f32 {
        self.calm.iter().filter(|c| **c).count() as f32 / self.calm.len() as f32
    }

    /// Keep only these rows (`y0, y1` pairs, starting on multiples of 8), so several workers on a phone do not each hold a whole picture.
    /// `band_data` and `preview_rows` then work for these rows only; `grade` and `image` need a tracer that holds every row.
    pub fn set_rows(&mut self, pairs: &[u32]) {
        self.slot = vec![NO_ROW; self.h];
        let mut n = 0;
        for p in pairs.chunks_exact(2) {
            for y in p[0]..p[1].min(self.h as u32) {
                if self.slot[y as usize] == NO_ROW {
                    self.slot[y as usize] = n;
                    n += 1;
                }
            }
        }
        let k = n as usize * self.w;
        self.acc = vec![ZERO; k];
        self.alb = vec![ZERO; k];
        self.nrm = vec![ZERO; k];
        self.vol = vec![ZERO; k];
        self.dep = vec![0.0; k];
        self.sq = vec![0.0; k];
        self.cnt = vec![0.0; k];
        self.reset();
    }

    pub fn reset(&mut self) {
        self.acc.fill(ZERO);
        self.alb.fill(ZERO);
        self.nrm.fill(ZERO);
        self.vol.fill(ZERO);
        self.dep.fill(0.0);
        self.sq.fill(0.0);
        self.cnt.fill(0.0);
        self.calm.fill(false);
        self.spp = 0;
    }

    /// Adds `passes` samples per pixel.
    pub fn render(&mut self, passes: u32) {
        for _ in 0..passes.max(1) {
            self.render_rows(0, self.h as u32);
            self.finish_pass();
        }
    }

    /// Adds samples to the rows from `y0` up to `y1` only, so a caller can report progress inside one pass.
    /// Call `finish_pass` once every row of the pass has been drawn.
    pub fn render_rows(&mut self, y0: u32, y1: u32) {
        let y1 = (y1 as usize).min(self.h);
        for y in (y0 as usize)..y1 {
            self.row(y);
        }
    }
    pub fn finish_pass(&mut self) {
        self.spp += 1;
        if self.calm_at > 0.0 && self.spp >= 8 && self.spp.is_multiple_of(4) {
            self.find_calm();
        }
    }

    /// Like `image`, with a finishing pass: `bloom` (0..1), `vignette` (0..1), `grain` (0..1), `contrast` and `saturation` around 1.
    #[allow(clippy::too_many_arguments)]
    pub fn image_fx(
        &self,
        denoise: bool,
        exposure: f32,
        bloom: f32,
        vignette: f32,
        grain: f32,
        contrast: f32,
        saturation: f32,
    ) -> Vec<u8> {
        self.grade(
            denoise,
            &[
                exposure, 0.0, bloom, 0.0, vignette, grain, contrast, saturation,
            ],
        )
    }

    /// The finished picture as RGBA. `g`: exposure in stops, automatic exposure key (0 is off, then exposure is on top of it),
    /// bloom, streak, vignette, grain, contrast, saturation, warmth -1..1, green -1..1, tone (0 ACES, 1 AgX, 2 none, 3 neutral), fringe,
    /// bars (a ratio such as 2.39, 0 is none), shadow rgb, highlight rgb, sharpen, grain seed, fade 0..1, dither. Missing ones are neutral.
    pub fn grade(&self, denoise: bool, g: &[f32]) -> Vec<u8> {
        let at = |i: usize, d: f32| g.get(i).copied().unwrap_or(d);
        let mut col = self.light(denoise);
        let mut ev = at(0, 0.0);
        if at(1, 0.0) > 0.0 {
            ev += post::auto_ev(&col, at(1, 0.0));
        }
        let ex = (2.0f32).powf(ev);
        for c in col.iter_mut() {
            *c = *c * ex;
        }
        if at(2, 0.0) > 0.0 || at(3, 0.0) > 0.0 {
            post::bloom(self.w, self.h, &mut col, at(2, 0.0), at(3, 0.0));
        }
        post::finish(self.w, self.h, &col, &grade_of(g))
    }

    /// The exposure `grade` would pick for this picture, so a whole shot can share one value.
    pub fn auto_exposure(&self, key: f32) -> f32 {
        post::auto_ev(&self.light(false), key)
    }

    /// Raw accumulation for rows `y0..y1` (`band_stride` floats per pixel), so several workers can each draw a share and one of them finish the picture.
    pub fn band_data(&self, y0: u32, y1: u32) -> Vec<f32> {
        let (y0, y1) = (y0 as usize, (y1 as usize).min(self.h));
        let mut out = Vec::with_capacity((y1 - y0) * self.w * BAND);
        for i in (y0..y1).flat_map(|y| self.kept(y)) {
            let (a, b, n, q) = (self.acc[i], self.alb[i], self.nrm[i], self.vol[i]);
            out.extend_from_slice(&[
                a.x,
                a.y,
                a.z,
                b.x,
                b.y,
                b.z,
                n.x,
                n.y,
                n.z,
                self.dep[i],
                self.sq[i],
                q.x,
                q.y,
                q.z,
                self.cnt[i],
            ]);
        }
        out
    }

    /// Puts rows from `band_data` in place.
    pub fn put_band(&mut self, y0: u32, data: &[f32]) {
        let y1 = (y0 as usize + data.len() / (BAND * self.w)).min(self.h);
        let at: Vec<usize> = (y0 as usize..y1).flat_map(|y| self.kept(y)).collect();
        for (i, px) in at.into_iter().zip(data.chunks_exact(BAND)) {
            self.acc[i] = v(px[0], px[1], px[2]);
            self.alb[i] = v(px[3], px[4], px[5]);
            self.nrm[i] = v(px[6], px[7], px[8]);
            self.dep[i] = px[9];
            self.sq[i] = px[10];
            self.vol[i] = v(px[11], px[12], px[13]);
            self.cnt[i] = px[14];
        }
    }

    pub fn set_samples(&mut self, n: u32) {
        self.spp = n;
    }

    /// Quick look (no denoise) at rows `y0..y1`, as RGBA, for the live view while a render runs.
    pub fn preview_rows(&self, y0: u32, y1: u32, exposure: f32, tone: u32) -> Vec<u8> {
        let (y0, y1) = (y0 as usize, (y1 as usize).min(self.h));
        let ex = (2.0f32).powf(exposure);
        let mut out = Vec::with_capacity((y1 - y0) * self.w * 4);
        for i in (y0..y1).flat_map(|y| self.kept(y)) {
            let m = post::tone(
                (self.acc[i] + self.vol[i]) * (ex / self.cnt[i].max(1.0)),
                tone,
            );
            out.extend_from_slice(&[
                post::to_srgb(m.x),
                post::to_srgb(m.y),
                post::to_srgb(m.z),
                255,
            ]);
        }
        out
    }

    /// The same quick look with the finish of `grade` (its first two numbers are ignored: `exposure` is final), without glow, grain or
    /// sharpening, so a picture keeps its colours when it is done.
    pub fn preview_graded(&self, y0: u32, y1: u32, exposure: f32, g: &[f32]) -> Vec<u8> {
        let (y0, y1) = (y0 as usize, (y1 as usize).min(self.h));
        let (g, ex) = (grade_of(g), (2.0f32).powf(exposure));
        let bar = g.bar(self.w, self.h);
        let mut out = Vec::with_capacity((y1 - y0) * self.w * 4);
        for y in y0..y1 {
            for (x, i) in self.kept(y).enumerate() {
                let c = (self.acc[i] + self.vol[i]) * (ex / self.cnt[i].max(1.0));
                let m = if y < bar || y >= self.h - bar {
                    ZERO
                } else {
                    g.pixel(c, g.corner(post::corner_r2(x, y, self.w, self.h)))
                };
                for q in [m.x, m.y, m.z] {
                    out.push((q.clamp(0.0, 1.0) * 255.0 + 0.5) as u8);
                }
                out.push(255);
            }
        }
        out
    }

    /// 8-bit RGBA, tone mapped. `denoise` smooths with an edge-aware filter; `exposure` is in stops.
    pub fn image(&self, denoise: bool, exposure: f32) -> Vec<u8> {
        self.grade(denoise, &[exposure])
    }
    /// Distance from the camera per pixel, metres (1e8 and more is sky).
    pub fn depth_map(&self) -> Vec<f32> {
        (0..self.w * self.h)
            .map(|i| self.dep[i] / self.cnt[i].max(1.0))
            .collect()
    }
}

fn clamp_to(c: V, max: f32) -> V {
    let m = c.max_c();
    if !(m <= max) {
        if m.is_finite() {
            c * (max / m)
        } else {
            ZERO
        }
    } else {
        c
    }
}

/// Everything shading needs to know about the point that was hit.
struct Surf {
    a: V,
    r: f32,
    m: f32,
    e: V,
    coat: f32,
    leaf: f32,
    n: V,
}

#[derive(Default)]
struct Px {
    c: V,
    a: V,
    n: V,
    d: f32,
    fog: V,
}

impl Tracer {
    /// Averaged light of the whole picture, denoised if asked, fog included.
    fn light(&self, denoise: bool) -> Vec<V> {
        let nn = self.acc.len();
        let k: Vec<f32> = self.cnt.iter().map(|c| 1.0 / c.max(1.0)).collect();
        let mut col: Vec<V> = (0..nn).map(|i| self.acc[i] * k[i]).collect();
        let mut vol: Vec<V> = (0..nn).map(|i| self.vol[i] * k[i]).collect();
        if denoise && self.spp > 0 && nn == self.w * self.h {
            let mut var: Vec<f32> = (0..nn)
                .map(|i| {
                    let m = col[i].lum();
                    if self.cnt[i] < 2.0 {
                        return m * m;
                    }
                    (self.sq[i] * k[i] - m * m).max(0.0) / (self.cnt[i] - 1.0)
                })
                .collect();
            let alb: Vec<V> = (0..nn).map(|i| self.alb[i] * k[i]).collect();
            let nrm: Vec<V> = (0..nn)
                .map(|i| {
                    if self.nrm[i].len() > 1e-6 {
                        self.nrm[i].norm()
                    } else {
                        v(0.0, 1.0, 0.0)
                    }
                })
                .collect();
            let dep: Vec<f32> = (0..nn).map(|i| self.dep[i] * k[i]).collect();
            let f = post::Frame {
                w: self.w,
                h: self.h,
                alb: &alb,
                nrm: &nrm,
                dep: &dep,
            };
            post::denoise(&f, &mut col, &mut var);
            if self.fog.is_some() {
                post::smooth_fog(&f, &mut vol);
            }
        }
        for i in 0..nn {
            col[i] = col[i] + vol[i];
        }
        col
    }

    /// Where row `y` lives in the buffers (nothing when this tracer does not hold it).
    fn kept(&self, y: usize) -> std::ops::Range<usize> {
        match self.slot[y] {
            NO_ROW => 0..0,
            s => s as usize * self.w..(s as usize + 1) * self.w,
        }
    }

    /// Marks 8 x 8 tiles that no longer change.
    fn find_calm(&mut self) {
        let tw = self.w.div_ceil(8);
        for ty in 0..self.h.div_ceil(8) {
            for tx in 0..tw {
                let (mut e, mut m, mut n) = (0.0, 0.0, 0.0f32);
                for y in ty * 8..(ty * 8 + 8).min(self.h) {
                    let row = self.kept(y);
                    for x in tx * 8..(tx * 8 + 8).min(row.len()) {
                        let i = row.start + x;
                        if self.cnt[i] < 8.0 {
                            continue;
                        }
                        let k = 1.0 / self.cnt[i];
                        let l = self.acc[i].lum() * k;
                        e += ((self.sq[i] * k - l * l).max(0.0) * k).sqrt();
                        m += l + self.vol[i].lum() * k;
                        n += 1.0;
                    }
                }
                self.calm[ty * tw + tx] = n > 0.0 && e < self.calm_at * (m + 0.002 * n);
            }
        }
    }

    fn row(&mut self, y: usize) {
        let aspect = self.w as f32 / self.h as f32;
        let tw = self.w.div_ceil(8);
        let row = self.kept(y);
        for x in 0..row.len() {
            if self.calm[(y / 8) * tw + x / 8] {
                continue;
            }
            let i = row.start + x;
            let mut rng = Rng::at((y * self.w + x) as u32, self.frame, self.cnt[i] as u32);
            // a tent filter one and a half pixels wide: smooth edges without softening the picture
            let (jx, jy) = rng.f2();
            let tent = |u: f32| {
                0.5 + 0.75
                    * if u < 0.5 {
                        (2.0 * u).sqrt() - 1.0
                    } else {
                        1.0 - (2.0 - 2.0 * u).sqrt()
                    }
            };
            let sx = ((x as f32 + tent(jx)) / self.w as f32) * 2.0 - 1.0;
            let sy = 1.0 - ((y as f32 + tent(jy)) / self.h as f32) * 2.0;
            let tm = self.odd.moment(rng.f() - 0.5, sx, sy, aspect);
            let (mut o, mut r, mut u, mut f) = (self.cam_pos, self.cam_r, self.cam_u, self.cam_f);
            if let Some((dp, dt)) = self.cam_move {
                f = (self.cam_f * self.focus + (dt - dp) * tm).norm();
                o = o + dp * tm;
                r = f.cross(self.cam_u).norm();
                u = r.cross(f);
            }
            let mut dir = (r * (sx * self.tan_half * aspect) + u * (sy * self.tan_half) + f).norm();
            if self.aperture > 0.0 {
                let at = o + dir * (self.focus / dir.dot(f).max(0.1));
                let (dx, dy) = disc(&mut rng);
                o = o + r * (dx * self.aperture) + u * (dy * self.aperture);
                dir = (at - o).norm();
            }
            let s = self.radiance(o, dir, tm, &mut rng);
            let c = clamp_to(s.c, self.clamp);
            let l = c.lum();
            self.acc[i] = self.acc[i] + c;
            self.sq[i] += l * l;
            self.alb[i] = self.alb[i] + s.a;
            self.nrm[i] = self.nrm[i] + s.n;
            self.dep[i] += s.d;
            self.vol[i] = self.vol[i] + clamp_to(s.fog, self.clamp * 0.5);
            self.cnt[i] += 1.0;
        }
    }

    // ---- lamps ----

    fn light_table(&mut self) {
        let nl = self.lights.len();
        let total = nl + self.glows.len();
        self.cdf.clear();
        self.grid = LightGrid::default();
        if total == 0 {
            return;
        }
        let power = |i: usize| {
            if i < nl {
                self.lights[i].rad.lum() * 4.0 * PI
            } else {
                let g = &self.glows[i - nl];
                g.emit.lum() * g.area * PI
            }
        };
        let mut s = 0.0;
        for i in 0..total {
            s += power(i).max(1e-6);
            self.cdf.push(s);
        }
        for c in self.cdf.iter_mut() {
            *c /= s;
        }
        let pos: Vec<(V, f32)> = (0..total)
            .map(|i| {
                let q = if i < nl {
                    self.lights[i].pos
                } else {
                    let g = &self.glows[i - nl];
                    g.a + (g.e1 + g.e2) * (1.0 / 3.0)
                };
                (q, power(i))
            })
            .collect();
        if total <= PER {
            return;
        }
        let (mut lo, mut hi) = (ONE * f32::MAX, ONE * f32::MIN);
        for (q, _) in &pos {
            lo = lo.vmin(*q);
            hi = hi.vmax(*q);
        }
        let pad = 12.0;
        lo = lo - ONE * pad;
        hi = hi + ONE * pad;
        let size = ((hi.x - lo.x) / GRID as f32, (hi.z - lo.z) / GRID as f32);
        self.grid.lo = (lo.x, lo.z);
        self.grid.k = (1.0 / size.0, 1.0 / size.1);
        self.grid.cells = vec![0; GRID * GRID * PER];
        self.grid.len = vec![0; GRID * GRID];
        let soft = size.0 * size.0 * 0.25 + size.1 * size.1 * 0.25 + 4.0;
        for cy in 0..GRID {
            for cx in 0..GRID {
                let (x, z) = (
                    lo.x + (cx as f32 + 0.5) * size.0,
                    lo.z + (cy as f32 + 0.5) * size.1,
                );
                let mut best: Vec<(f32, u32)> = Vec::with_capacity(PER + 1);
                for (i, (q, p)) in pos.iter().enumerate() {
                    let (dx, dz) = (q.x - x, q.z - z);
                    let s = p / (dx * dx + dz * dz + soft);
                    if best.len() < PER || s > best[best.len() - 1].0 {
                        let at = best.partition_point(|b| b.0 > s);
                        best.insert(at, (s, i as u32));
                        best.truncate(PER);
                    }
                }
                let c = cy * GRID + cx;
                self.grid.len[c] = best.len() as u8;
                for (k, b) in best.iter().enumerate() {
                    self.grid.cells[c * PER + k] = b.1;
                }
            }
        }
    }

    fn near(&self, p: V) -> &[u32] {
        if self.grid.len.is_empty() {
            return &[];
        }
        let x = ((p.x - self.grid.lo.0) * self.grid.k.0).clamp(0.0, GRID as f32 - 1.0) as usize;
        let z = ((p.z - self.grid.lo.1) * self.grid.k.1).clamp(0.0, GRID as f32 - 1.0) as usize;
        let c = z * GRID + x;
        &self.grid.cells[c * PER..c * PER + self.grid.len[c] as usize]
    }

    /// A point on lamp `i` as seen from `p`: direction, distance and light arriving (without the cosine at `p`).
    /// Glowing triangles come back per unit of area pdf.
    fn lamp_at(&self, i: usize, p: V, s: (f32, f32)) -> (V, f32, V) {
        let nl = self.lights.len();
        if i < nl {
            let lt = &self.lights[i];
            let mut lp = lt.pos;
            if lt.radius > 0.0 {
                let (t1, t2) = basis((lt.pos - p).norm());
                let (r, a) = (s.0.sqrt() * lt.radius, s.1 * 2.0 * PI);
                lp = lp + t1 * (r * a.cos()) + t2 * (r * a.sin());
            }
            let to = lp - p;
            let d2 = to.dot(to).max(1e-4);
            let d = d2.sqrt();
            let l = to * (1.0 / d);
            let mut cone = 1.0;
            if lt.cos_o > -1.0 {
                cone = smooth(lt.cos_o, lt.cos_i.max(lt.cos_o + 1e-4), (-l).dot(lt.axis));
            }
            // a lamp has a size: very close to it the light levels off
            return (l, d, lt.rad * (cone / d2.max(lt.radius * lt.radius)));
        }
        let g = &self.glows[i - nl];
        let k = s.0.sqrt();
        let to = g.a + g.e1 * (k * (1.0 - s.1)) + g.e2 * (k * s.1) - p;
        let d2 = to.dot(to).max(1e-5);
        let d = d2.sqrt();
        let l = to * (1.0 / d);
        (
            l,
            d,
            g.emit * (l.dot(g.n).abs() * g.area / d2.max(g.area * 0.05)),
        )
    }

    /// Picks one lamp by resampling a handful of candidates with `want`, and returns direction, distance and its weighted light.
    fn pick_lamp(&self, p: V, rng: &mut Rng, want: impl Fn(V, V) -> f32) -> Option<(V, f32, V)> {
        let total = self.cdf.len();
        if total == 0 {
            return None;
        }
        let near = self.near(p);
        let tries = if total == 1 { 1 } else { total.min(8) };
        let (mut sum, mut best) = (0.0, None);
        let (pick, keep) = rng.f2();
        let mut keep = keep;
        let base = rng.f2();
        for k in 0..tries {
            let u = (pick + k as f32 / tries as f32).fract();
            let i = if !near.is_empty() && k % 4 != 3 {
                near[((u * near.len() as f32) as usize).min(near.len() - 1)] as usize
            } else {
                self.cdf.partition_point(|c| *c < u).min(total - 1)
            };
            let pc = self.cdf[i] - if i > 0 { self.cdf[i - 1] } else { 0.0 };
            let pn = if near.contains(&(i as u32)) {
                1.0 / near.len() as f32
            } else {
                0.0
            };
            // both ways of choosing, in the shares they were used
            let far = if near.is_empty() {
                1.0
            } else {
                (tries / 4) as f32 / tries as f32
            };
            let pdf = pc * far + pn * (1.0 - far);
            let s = (
                (base.0 + k as f32 * 0.754_877_7).fract(),
                (base.1 + k as f32 * 0.569_840_3).fract(),
            );
            let (l, d, e) = self.lamp_at(i, p, s);
            let t = want(l, e);
            if t > 0.0 && pdf > 0.0 {
                let w = t / pdf;
                sum += w;
                let c = w / sum;
                if keep < c {
                    keep /= c;
                    best = Some((l, d, e, t));
                } else {
                    keep = (keep - c) / (1.0 - c).max(1e-6);
                }
            }
        }
        best.map(|(l, d, e, t)| (l, d, e * (sum / (tries as f32 * t))))
    }

    /// Light arriving straight from the sun and one lamp, already multiplied by how the surface reflects it.
    fn direct(&self, p: V, ng: V, vw: V, s: &Surf, eps: f32, tm: f32, me: u32, rng: &mut Rng) -> V {
        let tm = tm + self.odd.shadow;
        let f0 = v(0.04, 0.04, 0.04).lerp(s.a, s.m);
        let dif = s.a * ((1.0 - s.m) / PI);
        let wide = s.r.max(0.1);
        let gloss = s.r >= 0.25;
        let f = |l: V, lobe: bool| {
            let nl = s.n.dot(l);
            if nl <= 0.0 {
                return dif * (s.leaf * -nl);
            }
            let mut c = dif * (nl * (1.0 - s.leaf * 0.5));
            if lobe {
                c = c + ggx_eval(s.n, vw, l, wide, f0);
                if s.coat > 0.0 {
                    c = c + ggx_eval(s.n, vw, l, 0.1, v(0.04, 0.04, 0.04)) * s.coat;
                }
            }
            c
        };
        let start = |l: V| p + if l.dot(ng) > 0.0 { ng } else { -ng } * eps;
        // a normal that leans past the real surface must not let light through a wall
        let through = |l: V| s.leaf > 0.0 || l.dot(ng) > 0.0;
        let mut col = ZERO;
        if self.sky.sun_col.max_c() > 0.0 {
            let (sx, sy) = disc(rng);
            let c = self.sky.sun_cos;
            let sr = (1.0 - c * c).max(0.0).sqrt() / c.max(0.2);
            let (t1, t2) = basis(self.sky.sun_dir);
            let l = (self.sky.sun_dir + t1 * (sx * sr) + t2 * (sy * sr)).norm();
            let k = f(l, true);
            if k.max_c() > 0.0 && through(l) {
                let ink = self.odd.ink(p, self.sky.sun_dir, l.dot(s.n).abs());
                if ink > 0.0 {
                    let vis = self.visible(start(l), l, f32::MAX, tm, me);
                    col = col + k.mul(self.sky.sun_col).mul(vis) * ink;
                }
            }
        }
        let nl = self.lights.len();
        // soft lamps have no body to be hit, so their highlight always comes from here; glowing meshes also show up in sharp reflections
        let lobe = gloss || self.glows.is_empty() || nl > 0;
        if let Some((l, d, e)) = self.pick_lamp(p, rng, |l, e| {
            if through(l) {
                f(l, lobe).mul(e).lum()
            } else {
                0.0
            }
        }) {
            let vis = self.visible(start(l), l, d - 2.0 * eps - 1e-3, tm, me);
            col = col + f(l, lobe).mul(e).mul(vis);
        }
        col
    }

    // ---- fog ----

    /// Optical depth along a ray up to `t`, for fog that thins with height.
    fn haze(&self, f: &Fog, o: V, d: V, t: f32) -> f32 {
        let t = t.min(f.far);
        let r = f.density * (-(o.y - f.base) * f.fall).clamp(-20.0, 6.0).exp();
        let k = d.y * f.fall;
        if (k * t).abs() < 1e-4 {
            r * t
        } else {
            r * (1.0 - (-k * t).max(-60.0).min(40.0).exp()) / k
        }
    }

    /// Light scattered towards the eye on the way, and how much of what lies behind still gets through.
    fn mist(&self, o: V, d: V, t: f32, tm: f32, rng: &mut Rng) -> (V, f32) {
        let Some(f) = self.fog else {
            return (ZERO, 1.0);
        };
        let all = self.haze(&f, o, d, t);
        let clear = (-all).exp();
        let part = 1.0 - clear;
        if part < 1e-4 {
            return (ZERO, clear);
        }
        let want = -(1.0 - rng.f() * part).max(1e-9).ln();
        let r = f.density * (-(o.y - f.base) * f.fall).clamp(-20.0, 6.0).exp();
        let k = d.y * f.fall;
        let at = if k.abs() < 1e-5 {
            want / r
        } else {
            let q = 1.0 - want * k / r;
            if q > 1e-9 {
                -q.ln() / k
            } else {
                t.min(f.far)
            }
        };
        let p = o + d * at.clamp(0.0, t.min(f.far));
        let phase = |c: f32| {
            let g = f.g;
            (1.0 - g * g) / (4.0 * PI * (1.0 + g * g - 2.0 * g * c).max(1e-4).powf(1.5))
        };
        let mut c = self.sky.amb;
        if self.sky.sun_col.max_c() > 0.0 {
            let vis = self.visible(p, self.sky.sun_dir, f32::MAX, tm + self.odd.shadow, ALL);
            c = c + self.sky.sun_col.mul(vis) * phase(d.dot(self.sky.sun_dir));
        }
        if let Some((l, ds, e)) = self.pick_lamp(p, rng, |_, e| e.lum()) {
            let vis = self.visible(p, l, ds - 0.02, tm + self.odd.shadow, ALL);
            c = c + e.mul(vis) * phase(d.dot(l));
        }
        (c.mul(f.tint) * part, clear)
    }

    // ---- surface ----

    fn shade(&self, h: &Hit, o: V, d: V, tm: f32, fp: f32, fine: bool) -> (Surf, V, bool, &Mat) {
        let (tri, inst) = (h.tri, &self.insts[h.inst]);
        let mt = &self.mats[self.tm[tri] as usize];
        let k0 = 1.0 - h.u - h.w;
        let shift = if inst.moving { inst.vel * tm } else { ZERO };
        let mut p = o + d * h.t - shift;
        let mut dl = d;
        let (a, b, c) = (self.p[tri * 3], self.p[tri * 3 + 1], self.p[tri * 3 + 2]);
        let mut gn = (b - a).cross(c - a).norm();
        let sn =
            (self.n[tri * 3] * k0 + self.n[tri * 3 + 1] * h.u + self.n[tri * 3 + 2] * h.w).norm();
        let (gl, nl) = (gn, sn);
        let mut n = sn;
        if !inst.id {
            p = a * k0 + b * h.u + c * h.w;
            dl = inst.inv.dir(d).norm();
            gn = inst.inv.dir_t(gn).norm();
            n = inst.inv.dir_t(n).norm();
        }
        if inst.turning {
            dl = inst.inv.dir(turn(d, inst.spin, -tm)).norm();
            gn = turn(gn, inst.spin, tm);
            n = turn(n, inst.spin, tm);
        }
        let front = d.dot(gn) < 0.0;
        let ng = if front { gn } else { -gn };
        if n.dot(ng) < 0.0 {
            n = -n;
        }
        // textures
        let mut alb = mt.albedo;
        if !self.tc.is_empty() {
            alb = alb.mul(
                self.tc[tri * 3] * k0 + self.tc[tri * 3 + 1] * h.u + self.tc[tri * 3 + 2] * h.w,
            );
        }
        alb = alb.mul(ONE.lerp(inst.tint, mt.tint));
        let (mut rough, mut metal, mut emit) = (
            mt.rough,
            mt.metal,
            mt.emit.mul(ONE.lerp(inst.tint, mt.tint)),
        );
        if !self.uv.is_empty() && mt.tex.iter().any(|t| *t >= 0) {
            let (ua, ub, uc) = (self.uv[tri * 3], self.uv[tri * 3 + 1], self.uv[tri * 3 + 2]);
            let q = |i: usize| (ua[i] * k0 + ub[i] * h.u + uc[i] * h.w) * mt.uv_scale;
            let (tu, tv) = (q(0), q(1));
            if mt.tex[0] >= 0 {
                alb = alb.mul(self.texs[mt.tex[0] as usize].get(tu, tv).0);
            }
            if mt.tex[2] >= 0 {
                let t = self.texs[mt.tex[2] as usize].get(tu, tv).0;
                rough = (rough * t.y).clamp(0.02, 1.0);
                metal *= t.z;
            }
            if mt.tex[3] >= 0 {
                emit = emit.mul(self.texs[mt.tex[3] as usize].get(tu, tv).0);
            }
            if mt.tex[1] >= 0 && fine {
                let t = self.texs[mt.tex[1] as usize].get(tu, tv).0;
                let (e1, e2) = (b - a, c - a);
                let (du1, dv1, du2, dv2) =
                    (ub[0] - ua[0], ub[1] - ua[1], uc[0] - ua[0], uc[1] - ua[1]);
                let det = du1 * dv2 - du2 * dv1;
                if det.abs() > 1e-12 {
                    let r = 1.0 / det;
                    let mut tx = (e1 * dv2 - e2 * dv1) * r;
                    let mut ty = (e2 * du1 - e1 * du2) * r;
                    if !inst.id {
                        tx = inst.m.dir(tx);
                        ty = inst.m.dir(ty);
                    }
                    if inst.turning {
                        tx = turn(tx, inst.spin, tm);
                        ty = turn(ty, inst.spin, tm);
                    }
                    let tx = (tx - n * n.dot(tx)).norm();
                    let ty = (ty - n * n.dot(ty)).norm();
                    let q = (t * 2.0 - ONE) * mt.nrm_k;
                    // glTF normal maps: green points up the texture, and texture rows run down
                    n = (tx * q.x - ty * q.y + n * (t.z * 2.0 - 1.0).max(0.05)).norm();
                }
            }
        }
        let mut coat = mt.coat;
        if mt.kind > 0 || (self.wet > 0.0 && mt.wet > 0.0) {
            // the pattern frame: level along walls, x and z on floors
            let k = mt.scale / inst.scale.max(1e-6);
            let q = p * (inst.scale / mt.scale);
            let ax = nl.y.abs() > 0.75;
            let (tu, tw) = if ax {
                (v(1.0, 0.0, 0.0), v(0.0, 0.0, 1.0))
            } else {
                let t = v(-gl.z, 0.0, gl.x).norm();
                // the up direction of a sloped wall or roof stays on its surface
                let w = v(0.0, 1.0, 0.0) - nl * nl.y;
                (t, w.norm())
            };
            let up_len = if ax {
                1.0
            } else {
                (1.0 - nl.y * nl.y).max(0.05).sqrt()
            };
            let nw = if inst.id {
                nl
            } else if inst.turning {
                turn(inst.inv.dir_t(nl).norm(), inst.spin, tm)
            } else {
                inst.inv.dir_t(nl).norm()
            };
            let at = At {
                p: q,
                n: if front { nw } else { -nw },
                u: q.dot(tu),
                w: if ax { q.z } else { q.y / up_len },
                fp: fp / mt.scale,
                seed: inst.seed,
                view: v(dl.dot(tu), dl.dot(tw), dl.dot(nl).abs()),
                lit: self.lit,
                time: self.time,
            };
            let m2 = Mat {
                albedo: alb,
                rough,
                metal,
                coat,
                ..*mt
            };
            let mut l = look(&m2, &at, fine);
            let mut keep = 1.0;
            if self.wet > 0.0 && mt.wet > 0.0 {
                keep = 1.0 - soak(&mut l, &at, self.wet * mt.wet);
            }
            alb = l.a;
            rough = l.r.clamp(0.02, 1.0);
            metal = l.m;
            coat = l.coat;
            emit = emit + l.e;
            if fine && mt.bump > 0.0 && mt.kind > 0 {
                let e = (at.fp * 0.7).max(0.0006);
                let step = |du: f32, dw: f32| {
                    let at2 = At {
                        p: q + tu * du + tw * dw,
                        u: at.u + du,
                        w: at.w + dw,
                        ..at
                    };
                    look(&m2, &at2, true).h
                };
                let (hu, hw) = ((step(e, 0.0) - l.h) / e, (step(0.0, e) - l.h) / e);
                let s = mt.bump * keep;
                let lim = |x: f32| (x * s).clamp(-2.0, 2.0);
                let (mut a1, mut a2) = (tu, tw);
                if !inst.id {
                    a1 = inst.m.dir(tu).norm();
                    a2 = inst.m.dir(tw).norm();
                }
                if inst.turning {
                    a1 = turn(a1, inst.spin, tm);
                    a2 = turn(a2, inst.spin, tm);
                }
                n = (n - a1 * lim(hu) - a2 * lim(hw)).norm();
                let _ = k;
            }
        }
        // never let a bumped normal face away from the viewer: it would turn black
        let c = n.dot(-d);
        if c < 0.02 {
            n = (n - d * (0.02 - c)).norm();
        }
        (
            Surf {
                a: alb.vmax(ZERO).min1(),
                r: rough,
                m: metal.clamp(0.0, 1.0),
                e: emit,
                coat,
                leaf: mt.leaf,
                n,
            },
            ng,
            front,
            mt,
        )
    }

    fn radiance(&self, mut o: V, mut d: V, eye: f32, rng: &mut Rng) -> Px {
        // the moment this path lives in, the kind of ray it is now, and the copy it left
        let (mut tm, mut kind, mut me) = (eye, CAMERA, ALL);
        let mut out = Px::default();
        let mut thr = ONE;
        // features for the denoiser come from the first surface that is not a mirror or glass
        let mut seen = false;
        let mut veil = ONE;
        // true while the path has only met mirrors and glass: reflections show the sun's disc, clouds and fog too
        let mut sharp = true;
        // the last bounce was sharp enough that lamps were not sampled for it
        let mut lamps_open = true;
        let mut inside = false;
        let mut dist = 0.0;
        let spread = self.tan_half * 2.0 / self.h as f32;
        for bounce in 0..self.max_bounces {
            let hit = self.meet(o, d, f32::MAX, tm, kind, me);
            let far = hit.as_ref().map_or(f32::MAX, |h| h.t);
            if self.fog.is_some() && sharp && !inside {
                let (g, clear) = self.mist(o, d, far, tm, rng);
                if bounce == 0 {
                    out.fog = g;
                } else {
                    out.c = out.c + thr.mul(g);
                }
                thr = thr * clear;
            }
            let Some(hit) = hit else {
                let s = match self.sky.plain {
                    Some(bg) if bounce == 0 => bg,
                    _ => self.sky.color(d, sharp),
                };
                let c = thr.mul(s);
                out.c = out.c
                    + if bounce > 0 {
                        clamp_to(c, self.clamp * 0.5)
                    } else {
                        c
                    };
                if !seen {
                    out.a = veil;
                    out.d = 1e9;
                }
                break;
            };
            dist += hit.t;
            let fine = bounce == 0 || sharp;
            let (s, ng, _front, m) = self.shade(&hit, o, d, tm, dist * spread, fine);
            let p = o + d * hit.t;
            let eps = 1e-3 * (1.0 + dist * 0.004);
            me = self.insts[hit.inst].rays;
            if s.e.max_c() > 0.0 && (lamps_open || !m.is_lamp()) {
                let c = thr.mul(s.e);
                out.c = out.c
                    + if bounce > 0 {
                        clamp_to(c, self.clamp * 0.5)
                    } else {
                        c
                    };
            }
            let vw = -d;
            let cosv = vw.dot(s.n).clamp(0.0, 1.0);
            if m.trans > 0.0 && rng.f() < m.trans {
                if !seen && m.trans < 0.5 {
                    seen = true;
                    out.a = veil.mul(s.a);
                    out.n = s.n;
                    out.d = dist;
                }
                if m.thin {
                    // a pane: the two faces together, no bending
                    let r0 = ((m.ior - 1.0) / (m.ior + 1.0)).powi(2);
                    let fr = r0 + (1.0 - r0) * (1.0 - cosv).powi(5);
                    if rng.f() < 2.0 * fr / (1.0 + fr) {
                        d = reflect(d, s.n);
                        if d.dot(ng) <= 0.0 {
                            d = reflect(d, ng);
                        }
                        o = p + ng * eps;
                        (kind, tm) = (MIRROR, eye + self.odd.mirror);
                    } else {
                        thr = thr.mul(s.a);
                        o = p - ng * eps;
                    }
                    continue;
                }
                let eta = if inside { m.ior } else { 1.0 / m.ior };
                let (nd, crossed) = dielectric_direction(d, s.n, ng, s.r, eta, m.ior, rng);
                if crossed {
                    inside = !inside;
                }
                o = p + if crossed { -ng * eps } else { ng * eps };
                d = nd;
                if inside {
                    let q = |x: f32| x.max(0.02).sqrt();
                    thr = thr.mul(v(q(s.a.x), q(s.a.y), q(s.a.z)));
                }
                continue;
            }
            let f0 = v(0.04, 0.04, 0.04).lerp(s.a, s.m);
            let fres = f0 + (ONE - f0) * (1.0 - cosv).powi(5);
            let mirror = s.m > 0.5 && s.r < 0.12;
            if !seen {
                if mirror {
                    veil = veil.mul(fres.min1());
                } else {
                    seen = true;
                    let e = s.e.max_c();
                    out.a = veil.mul((s.a + fres * 0.5 + ONE * (e / (1.0 + e))).min1());
                    out.n = s.n;
                    out.d = dist;
                }
            }
            let c = thr.mul(self.direct(p, ng, vw, &s, eps, tm, me, rng));
            out.c = out.c
                + if bounce > 0 {
                    clamp_to(c, self.clamp * 0.4)
                } else {
                    c
                };
            // choose a lobe
            let dif = s.a * (1.0 - s.m);
            let lum_s = fres.lum();
            let ps = (lum_s / (lum_s + dif.lum() * (1.0 - lum_s)).max(1e-4)).clamp(0.06, 1.0);
            let ps = if dif.max_c() <= 0.0 {
                1.0
            } else {
                ps.min(0.94)
            };
            let po = p + ng * eps;
            let pc = s.coat * (0.04 + 0.96 * (1.0 - cosv).powi(5));
            let gloss;
            if pc > 0.0 && rng.f() < pc {
                // clear coat: a thin smooth lacquer over everything else
                d = reflect(d, s.n);
                gloss = 0.0;
                (kind, tm) = (MIRROR, eye + self.odd.mirror);
            } else if rng.f() < ps {
                gloss = s.r;
                (kind, tm) = (MIRROR, eye + self.odd.mirror);
                if s.r < 0.04 {
                    d = reflect(d, s.n);
                    thr = thr.mul(fres) * (1.0 / ps);
                } else {
                    let Some((nd, vh, g1)) = ggx_sample(vw, s.n, s.r, rng) else {
                        break;
                    };
                    let fh = f0 + (ONE - f0) * (1.0 - vh).powi(5);
                    thr = thr.mul(fh) * (g1 / ps);
                    d = nd;
                }
            } else {
                gloss = 1.0;
                kind = BOUNCE;
                let back = s.leaf > 0.0 && rng.f() < s.leaf * 0.5;
                let n = if back { -s.n } else { s.n };
                let (t1, t2) = basis(n);
                let (a, b, c) = cosine(rng);
                d = (t1 * a + t2 * b + n * c).norm();
                thr = thr.mul(dif) * (1.0 / (1.0 - ps));
                if back {
                    o = p - ng * eps;
                    if d.dot(ng) >= 0.0 {
                        break;
                    }
                }
            }
            if d.dot(ng) > 0.0 {
                o = po;
            } else if gloss < 1.0 || s.leaf <= 0.0 {
                break;
            }
            lamps_open = gloss < 0.25 && self.lights.is_empty();
            if gloss >= 0.12 {
                sharp = false;
            }
            if bounce > 1 {
                let q = thr.max_c().clamp(0.05, 0.95);
                if rng.f() > q {
                    break;
                }
                thr = thr * (1.0 / q);
            }
        }
        if !seen && out.d == 0.0 {
            out.a = veil;
            out.d = dist;
            out.n = v(0.0, 1.0, 0.0);
        }
        out
    }

    // ---- rays ----

    /// Walks the copies, then the triangles of each. `f` gets a triangle hit and returns true to stop.
    fn walk(
        &self,
        o: V,
        d: V,
        tmax: f32,
        tm: f32,
        kind: u32,
        me: u32,
        mut f: impl FnMut(f32, f32, f32, usize, usize) -> bool,
    ) {
        if self.order.is_empty() {
            return;
        }
        let ray = Slab::new(o, d);
        let mut best = tmax;
        let mut todo = Todo::new();
        let mut next = Some(self.top_root);
        while let Some(l) = next {
            if l.n == 0 {
                let w = &self.top[l.at as usize];
                let (m, t) = w.hits(&ray, best);
                todo.push(w, m, &t);
            }
            for k in 0..l.n {
                let ii = self.order[(l.at + k) as usize] as usize;
                let i = &self.insts[ii];
                if !meets(i.rays, kind, me) {
                    continue;
                }
                let (mut lo, mut ld, mut lr) = (o, d, ray);
                if i.moving {
                    lo = lo - i.vel * tm;
                    lr.o = lo;
                    if i.turning {
                        lo = i.pivot + turn(lo - i.pivot, i.spin, -tm);
                        ld = turn(ld, i.spin, -tm);
                    }
                }
                if !i.id {
                    lo = i.inv.point(lo);
                    ld = i.inv.dir(ld);
                    lr = Slab::new(lo, ld);
                }
                let root = self.meshes[i.mesh as usize].root;
                if self.walk_mesh(root, lo, ld, &lr, &mut todo, &mut best, |t, u, w, tri| {
                    f(t, u, w, tri, ii)
                }) {
                    return;
                }
            }
            next = todo.pop(0, best);
        }
    }

    #[inline(always)]
    fn walk_mesh(
        &self,
        root: Link,
        o: V,
        d: V,
        ray: &Slab,
        todo: &mut Todo,
        best: &mut f32,
        mut f: impl FnMut(f32, f32, f32, usize) -> bool,
    ) -> bool {
        let mark = todo.mark();
        let mut next = Some(root);
        while let Some(l) = next {
            if l.n == 0 {
                let w = &self.nodes[l.at as usize];
                let (m, t) = w.hits(ray, *best);
                todo.push(w, m, &t);
            }
            for k in 0..l.n {
                let tri = (l.at + k) as usize;
                let p = &self.p[tri * 3..tri * 3 + 3];
                if let Some((t, u, w)) = tri_hit(p[0], p[1], p[2], o, d, *best) {
                    if self.has_cut && self.is_hole(tri, u, w) {
                        continue;
                    }
                    if f(t, u, w, tri) {
                        return true;
                    }
                    // glass in front of a lamp lets the ray go on, so only a real hit shortens it
                    *best = t;
                }
            }
            next = todo.pop(mark, *best);
        }
        false
    }

    fn is_hole(&self, tri: usize, u: f32, w: f32) -> bool {
        let m = &self.mats[self.tm[tri] as usize];
        if m.cut <= 0.0 || m.tex[0] < 0 || self.uv.is_empty() {
            return false;
        }
        let (a, b, c) = (self.uv[tri * 3], self.uv[tri * 3 + 1], self.uv[tri * 3 + 2]);
        let q = |i: usize| (a[i] * (1.0 - u - w) + b[i] * u + c[i] * w) * m.uv_scale;
        self.texs[m.tex[0] as usize].get(q(0), q(1)).1 < m.cut
    }

    /// The nearest thing an ordinary ray meets.
    #[cfg(any(test, not(target_arch = "wasm32")))]
    fn intersect(&self, o: V, d: V, tmax: f32, tm: f32) -> Option<Hit> {
        self.meet(o, d, tmax, tm, CAMERA, ALL)
    }

    fn meet(&self, o: V, d: V, tmax: f32, tm: f32, kind: u32, me: u32) -> Option<Hit> {
        let mut best = None;
        self.walk(o, d, tmax, tm, kind, me, |t, u, w, tri, inst| {
            best = Some(Hit { t, u, w, tri, inst });
            false
        });
        best
    }

    /// How much light gets from `o` along `d` to `tmax`: black when something solid is in the way, tinted by glass.
    fn visible(&self, o: V, d: V, tmax: f32, tm: f32, me: u32) -> V {
        let mut from = o;
        let mut left = tmax;
        let mut c = ONE;
        for _ in 0..6 {
            let mut solid = false;
            let mut pane: Option<(f32, V)> = None;
            self.walk(from, d, left, tm, SHADOW, me, |t, _, _, tri, _| {
                let m = &self.mats[self.tm[tri] as usize];
                if m.trans > 0.5 {
                    pane = Some((t, m.albedo * (m.trans * if m.thin { 0.92 } else { 0.8 })));
                    return false;
                }
                solid = true;
                true
            });
            if solid {
                return ZERO;
            }
            let Some((t, k)) = pane else {
                return c;
            };
            c = c.mul(k);
            from = from + d * (t + 1e-3);
            left -= t + 1e-3;
            if left <= 0.0 {
                return c;
            }
        }
        ZERO
    }
}

#[cfg(test)]
mod tests;

/// The finish as JavaScript sends it; see `Tracer::grade`.
fn grade_of(g: &[f32]) -> post::Grade {
    let at = |i: usize, d: f32| g.get(i).copied().unwrap_or(d);
    post::Grade {
        vignette: at(4, 0.0),
        grain: at(5, 0.0),
        contrast: at(6, 1.0),
        saturation: at(7, 1.0),
        temp: at(8, 0.0),
        green: at(9, 0.0),
        tone: at(10, 0.0) as u32,
        fringe: at(11, 0.0),
        bars: at(12, 0.0),
        shadows: v(at(13, 0.0), at(14, 0.0), at(15, 0.0)),
        highlights: v(at(16, 0.0), at(17, 0.0), at(18, 0.0)),
        sharpen: at(19, 0.0),
        seed: at(20, 77.0) as i32,
        fade: at(21, 1.0),
        dither: at(22, 0.0) > 0.5,
    }
}
