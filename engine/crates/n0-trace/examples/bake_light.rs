//! Bakes one light at a time: `bake_light scene.bin out.bin spp probe_spp [layer,layer]`.
//! The scene file is written by tools/room-bake.mjs (little-endian u32 and f32, laid out in `main`).
use n0_trace::Tracer;
use std::sync::atomic::{AtomicUsize, Ordering};

struct In {
    b: Vec<u8>,
    at: usize,
}
impl In {
    fn u(&mut self) -> u32 {
        self.at += 4;
        u32::from_le_bytes(self.b[self.at - 4..self.at].try_into().unwrap())
    }
    fn us(&mut self, n: usize) -> Vec<u32> {
        (0..n).map(|_| self.u()).collect()
    }
    fn fs(&mut self, n: usize) -> Vec<f32> {
        (0..n).map(|_| f32::from_bits(self.u())).collect()
    }
}
fn each<T: Send + Copy + Default>(n: usize, f: impl Fn(usize) -> T + Sync) -> Vec<T> {
    let next = AtomicUsize::new(0);
    let threads = std::thread::available_parallelism().map_or(2, |n| n.get());
    let mut out = vec![T::default(); n];
    let parts: Vec<Vec<(usize, T)>> = std::thread::scope(|s| {
        let hs: Vec<_> = (0..threads)
            .map(|_| {
                s.spawn(|| {
                    let mut got = vec![];
                    loop {
                        let a = next.fetch_add(256, Ordering::Relaxed);
                        if a >= n {
                            return got;
                        }
                        got.extend((a..(a + 256).min(n)).map(|i| (i, f(i))));
                    }
                })
            })
            .collect();
        hs.into_iter().map(|h| h.join().unwrap()).collect()
    });
    for (i, x) in parts.into_iter().flatten() {
        out[i] = x;
    }
    out
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (spp, pspp): (u32, u32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let only: Option<Vec<usize>> = a
        .get(5)
        .map(|l| l.split(',').map(|x| x.parse().unwrap()).collect());
    let mut f = In {
        b: std::fs::read(&a[1]).unwrap(),
        at: 0,
    };
    let [nm, nx, nt, nl, ns, np] = f.us(6).try_into().unwrap();
    let mats = f.fs(nm as usize * 32);
    let glow = f.us(nm as usize); // which layer switches this material on, u32::MAX for none
    let texs: Vec<(u32, u32, Vec<u8>)> = (0..nx)
        .map(|_| {
            let (w, h) = (f.u(), f.u());
            let n = (w * h * 4) as usize;
            f.at += n;
            (w, h, f.b[f.at - n..f.at].to_vec())
        })
        .collect();
    let nt = nt as usize;
    let (pos, nrm, uv, tm) = (f.fs(nt * 9), f.fs(nt * 9), f.fs(nt * 6), f.us(nt));
    let layers: Vec<(bool, Vec<f32>, Vec<f32>)> = (0..nl)
        .map(|_| {
            let direct = f.u() > 0;
            let env = f.fs(20);
            let n = f.u() as usize;
            (direct, env, f.fs(n * 12))
        })
        .collect();
    let surf = f.fs(ns as usize * 6);
    let probes = f.fs(np as usize * 3);
    let v3 = |a: &[f32], i: usize| [a[i], a[i + 1], a[i + 2]];
    let mut out: Vec<u8> = vec![];
    let mut put = |x: &[f32]| out.extend(x.iter().flat_map(|x| x.to_le_bytes()));
    for (li, (direct, env, lights)) in layers.iter().enumerate() {
        let skip = only.as_ref().is_some_and(|o| !o.contains(&li));
        let t0 = std::time::Instant::now();
        let mut m = mats.clone();
        for (i, g) in glow.iter().enumerate() {
            if *g as usize != li {
                m[i * 32 + 5..i * 32 + 8].fill(0.0);
            }
        }
        let mut t = Tracer::new(8, 8);
        t.set_materials(&m);
        for (w, h, d) in &texs {
            t.add_texture(*w, *h, d, true);
        }
        let mesh = t.add_mesh(&pos, &nrm, &uv, &[], &tm);
        t.add_instances(
            mesh,
            &[1., 0., 0., 0., 1., 0., 0., 0., 1., 0., 0., 0.],
            &[],
            &[],
        );
        t.set_env(env);
        t.set_lights(lights);
        t.commit();
        t.set_max_bounces(7);
        t.set_weather(0.0, 0.3, 0.0, 5.0); // a low ceiling on stray bright paths: speckle costs more than a little lost light
        let t = &t;
        if li == 0 {
            // which points sit inside something, once
            put(&each(ns as usize, |i| {
                t.buried(v3(&surf, i * 6), Some(v3(&surf, i * 6 + 3)))
            }));
            put(&each(np as usize, |i| t.buried(v3(&probes, i * 3), None)));
        }
        let e = each(ns as usize, |i| {
            if skip {
                return [0.0; 3];
            }
            t.irradiance(
                v3(&surf, i * 6),
                v3(&surf, i * 6 + 3),
                spp,
                (i * 31 + li) as u32,
                *direct,
            )
        });
        put(e.as_flattened());
        let q = each(np as usize, |i| {
            if skip {
                return [0.0; 6];
            }
            t.probe(v3(&probes, i * 3), pspp, (i * 17 + li) as u32, *direct)
        });
        put(q.as_flattened());
        eprintln!("layer {li}: {:.1}s", t0.elapsed().as_secs_f32());
    }
    std::fs::write(&a[2], out).unwrap();
}
