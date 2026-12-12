//! Launcher and room kernels that used to live in page scripts: app routing and prefetch decisions, the cache class of a URL,
//! critically damped springs for icon and door motion, and the room's small animations (lava lamp, blinds, drawer, keyboard).
//! Everything is plain data in, plain data out, so it is tested natively and driven from JS through typed-array views.

/// The apps the launcher can open, in the order JS passes pages to `Router::new`.
pub const MAX_APPS: usize = 32;

/// What the page just did.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Event {
    /// The page settled after first paint.
    Idle = 0,
    /// Hover, focus or touch on an app link.
    Intent = 1,
}

/// How deeply to prefetch an app: its page and styles only, or also its module scripts and the engine wasm.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Depth {
    Shallow = 0,
    Deep = 1,
}

/// Remembers what was already prefetched and decides what to do next. No timers, no I/O.
pub struct Router {
    apps: usize,
    seen_shallow: u32,
    seen_deep: u32,
}

impl Router {
    pub fn new(apps: usize) -> Router {
        Router {
            apps: apps.min(MAX_APPS),
            seen_shallow: 0,
            seen_deep: 0,
        }
    }
    /// Returns `(app, depth)` pairs to prefetch now. `last` is the index of the app used last (or -1). `save` is Save-Data or a slow link.
    pub fn plan(&mut self, event: Event, app: i32, last: i32, save: bool) -> Vec<(u32, Depth)> {
        let mut out = Vec::new();
        let mut take = |me: &mut Router, a: usize, d: Depth| {
            let bit = 1u32 << a;
            let seen = if d == Depth::Deep {
                &mut me.seen_deep
            } else {
                &mut me.seen_shallow
            };
            if *seen & bit == 0 {
                *seen |= bit;
                out.push((a as u32, d));
            }
        };
        match event {
            Event::Intent => {
                if app >= 0 && (app as usize) < self.apps {
                    take(self, app as usize, Depth::Deep);
                }
            }
            Event::Idle => {
                if save {
                    return out;
                }
                if last >= 0 && (last as usize) < self.apps {
                    take(self, last as usize, Depth::Deep);
                }
                for a in 0..self.apps {
                    take(self, a, Depth::Shallow);
                }
            }
        }
        out
    }
}

/// Cache class of a same-origin URL: 1 = immutable (content-hashed `?v=` or a model/font file), 2 = launcher page (stale-while-revalidate), 0 = network first.
/// The service worker applies the same rules in `sw.js`; `tools/launcher-test.mjs` keeps the two in step.
pub fn cache_class(path: &str, query: &str) -> u8 {
    let hashed = query.trim_start_matches('?').split('&').any(|kv| {
        kv.strip_prefix("v=").is_some_and(|v| {
            !v.is_empty() && v.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
        })
    });
    let ext = path.rsplit('.').next().unwrap_or("");
    if hashed || matches!(ext, "glb" | "ktx2" | "woff" | "woff2") {
        return 1;
    }
    let name = path.rsplit('/').next().unwrap_or("");
    if name.is_empty() || name == "index.html" || name == "hub.html" {
        return 2;
    }
    0
}

/// Critically damped springs for `n` channels (a door's parallax x, y and scale, a monitor icon's lift, ...). Semi-implicit Euler in fixed
/// substeps so the result does not depend on the frame rate.
pub struct Springs {
    x: Vec<f32>,
    v: Vec<f32>,
    target: Vec<f32>,
    omega: f32,
}

impl Springs {
    /// `response` is the spring's natural frequency in Hz (higher is snappier).
    pub fn new(n: usize, response: f32) -> Springs {
        Springs {
            x: vec![0.0; n],
            v: vec![0.0; n],
            target: vec![0.0; n],
            omega: response.max(0.1) * std::f32::consts::TAU,
        }
    }
    pub fn len(&self) -> usize {
        self.x.len()
    }
    pub fn is_empty(&self) -> bool {
        self.x.is_empty()
    }
    pub fn set_target(&mut self, i: usize, t: f32) {
        if let Some(s) = self.target.get_mut(i) {
            *s = t;
        }
    }
    pub fn snap(&mut self, i: usize, t: f32) {
        if i < self.x.len() {
            self.x[i] = t;
            self.v[i] = 0.0;
            self.target[i] = t;
        }
    }
    /// Advance by `dt` seconds. Returns true while anything is still moving, so the page can stop its animation loop.
    pub fn step(&mut self, dt: f32) -> bool {
        let dt = dt.clamp(0.0, 0.1);
        let sub = 1.0 / 240.0;
        let mut left = dt;
        let (w2, c) = (self.omega * self.omega, 2.0 * self.omega);
        while left > 1e-6 {
            let h = left.min(sub);
            for i in 0..self.x.len() {
                let a = w2 * (self.target[i] - self.x[i]) - c * self.v[i];
                self.v[i] += a * h;
                self.x[i] += self.v[i] * h;
            }
            left -= h;
        }
        self.x
            .iter()
            .zip(&self.v)
            .zip(&self.target)
            .any(|((x, v), t)| (x - t).abs() > 1e-3 || v.abs() > 1e-3)
    }
    pub fn values(&self) -> &[f32] {
        &self.x
    }
}

/// Floats per lava blob in `RoomAnim::out`: x, y, z, scale y.
pub const BLOB_STRIDE: usize = 4;
/// Header floats in `RoomAnim::out`: blinds, drawer, keyboard lift, lava light, glow flicker.
pub const ANIM_HEAD: usize = 5;

/// The room's small animations. JS sets targets and calls `step` once per frame, then copies the outputs onto the scene objects.
pub struct RoomAnim {
    phase: Vec<f32>,
    speed: Vec<f32>,
    blinds: f32,
    drawer: f32,
    kb: f32,
    blinds_up: bool,
    drawer_open: bool,
    kb_up: bool,
    out: Vec<f32>,
}

impl RoomAnim {
    pub fn new(phase: &[f32], speed: &[f32]) -> RoomAnim {
        let n = phase.len().min(speed.len());
        RoomAnim {
            phase: phase[..n].to_vec(),
            speed: speed[..n].to_vec(),
            blinds: 0.0,
            drawer: 0.0,
            kb: 0.0,
            blinds_up: false,
            drawer_open: false,
            kb_up: false,
            out: vec![0.0; ANIM_HEAD + n * BLOB_STRIDE],
        }
    }
    pub fn set_targets(&mut self, blinds_up: bool, drawer_open: bool, kb_up: bool) {
        self.blinds_up = blinds_up;
        self.drawer_open = drawer_open;
        self.kb_up = kb_up;
    }
    /// Same motion as the Three.js loop it replaces (`src/room/main.js`, `extras.js`); `t` is seconds, `dt` the frame time.
    pub fn step(&mut self, t: f32, dt: f32) {
        let ease = |cur: f32, goal: f32, rate: f32| cur + (goal - cur) * (dt * rate).min(1.0);
        self.blinds = ease(self.blinds, f32::from(u8::from(self.blinds_up)), 3.0);
        self.drawer = ease(self.drawer, if self.drawer_open { 0.34 } else { 0.0 }, 8.0);
        self.kb = ease(self.kb, f32::from(u8::from(self.kb_up)), 7.0);
        self.out[0] = self.blinds;
        self.out[1] = self.drawer;
        self.out[2] = self.kb;
        self.out[3] = 0.8 + (t * 1.7).sin() * 0.15;
        self.out[4] = (t * 90.0).sin() * 0.004;
        for (i, (ph, sp)) in self.phase.iter().zip(&self.speed).enumerate() {
            let o = ANIM_HEAD + i * BLOB_STRIDE;
            self.out[o] = (t * 0.6 + ph).sin() * 0.012;
            self.out[o + 1] = 0.12 + ((t * sp + ph).sin() * 0.5 + 0.5) * 0.13;
            self.out[o + 2] = (t * 0.5 + ph).cos() * 0.01;
            self.out[o + 3] = 1.0 + (t * 1.3 + ph).sin() * 0.25;
        }
    }
    pub fn out(&self) -> &[f32] {
        &self.out
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn router_intent_then_idle() {
        let mut r = Router::new(7);
        assert_eq!(r.plan(Event::Intent, 3, -1, false), vec![(3, Depth::Deep)]);
        assert!(r.plan(Event::Intent, 3, -1, false).is_empty(), "no repeat");
        let idle = r.plan(Event::Idle, -1, 2, false);
        assert_eq!(idle[0], (2, Depth::Deep));
        assert_eq!(idle.iter().filter(|p| p.1 == Depth::Shallow).count(), 7);
        assert!(r.plan(Event::Idle, -1, 2, false).is_empty());
    }
    #[test]
    fn router_respects_save_data_and_bounds() {
        let mut r = Router::new(3);
        assert!(r.plan(Event::Idle, -1, 1, true).is_empty());
        assert!(r.plan(Event::Intent, 9, -1, false).is_empty());
        assert_eq!(
            r.plan(Event::Intent, 0, -1, true).len(),
            1,
            "intent still works on Save-Data"
        );
    }
    #[test]
    fn cache_classes_match_the_service_worker() {
        assert_eq!(cache_class("/assets/room.js", "?v=3ee3b7e0"), 1);
        assert_eq!(cache_class("/assets/models/human.glb", ""), 1);
        assert_eq!(cache_class("/index.html", ""), 2);
        assert_eq!(cache_class("/", ""), 2);
        assert_eq!(cache_class("/hub.html", "?room"), 2);
        assert_eq!(cache_class("/core.html", ""), 0);
        assert_eq!(cache_class("/assets/engine/n0engine_bg.wasm", ""), 0);
        assert_eq!(cache_class("/a.js", "?v="), 0);
    }
    #[test]
    fn springs_settle_without_overshoot_and_ignore_frame_rate() {
        let run = |fps: f32| {
            let mut s = Springs::new(1, 4.0);
            s.set_target(0, 1.0);
            let mut peak = 0.0f32;
            for _ in 0..(fps as usize) {
                s.step(1.0 / fps);
                peak = peak.max(s.values()[0]);
            }
            (s.values()[0], peak)
        };
        let (a, pa) = run(60.0);
        let (b, pb) = run(24.0);
        assert!((a - 1.0).abs() < 1e-2 && (b - 1.0).abs() < 1e-2);
        assert!(
            pa <= 1.001 && pb <= 1.001,
            "critically damped: no overshoot"
        );
        let mut s = Springs::new(1, 4.0);
        s.set_target(0, 1.0);
        let mut moving = true;
        for _ in 0..600 {
            moving = s.step(1.0 / 60.0);
        }
        assert!(!moving, "reports rest so the loop can stop");
    }
    #[test]
    fn room_anim_eases_and_stays_finite() {
        let mut a = RoomAnim::new(&[0.0, 1.5], &[0.4, 0.5]);
        a.set_targets(true, true, true);
        for i in 0..600 {
            a.step(i as f32 / 60.0, 1.0 / 60.0);
        }
        let o = a.out();
        assert!(
            (o[0] - 1.0).abs() < 0.01 && (o[1] - 0.34).abs() < 0.01 && (o[2] - 1.0).abs() < 0.01
        );
        assert!(o.iter().all(|v| v.is_finite()));
        assert_eq!(o.len(), ANIM_HEAD + 2 * BLOB_STRIDE);
        assert!(o[ANIM_HEAD + 1] > 0.11 && o[ANIM_HEAD + 1] < 0.26);
    }
}
