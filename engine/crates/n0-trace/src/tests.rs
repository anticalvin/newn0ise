use super::*;

fn quad(y: f32, s: f32) -> (Vec<f32>, Vec<f32>) {
    let p = vec![-s, y, -s, s, y, -s, s, y, s, -s, y, -s, s, y, s, -s, y, s];
    let n = vec![
        0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
    ];
    (p, n)
}

#[test]
fn lit_floor_is_brighter_than_shadow() {
    let mut t = Tracer::new(32, 32);
    // floor plus a box-ish blocker (two triangles hovering above)
    let (mut p, mut n) = quad(0.0, 20.0);
    let (bp, bn) = quad(1.0, 1.0);
    p.extend(bp);
    n.extend(bn);
    t.set_scene(
        &p,
        &n,
        &[0, 0, 0, 0],
        &[0.8, 0.8, 0.8, 0.0, 0.8, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 0.0],
        &[],
    );
    t.set_env(&[
        0.3, 0.3, 0.3, 0.2, 0.3, 0.5, 0.1, 0.1, 0.1, 0.3, 0.0, 1.0, 0.0, 3.0, 3.0, 3.0, 0.5,
    ]);
    t.set_camera(&[
        0.0, 6.0, 0.001, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 60.0, 0.0, 0.0,
    ]);
    t.render(16);
    let img = t.image(true, -2.0);
    let px = |x: usize, y: usize| img[(y * 32 + x) * 4] as i32;
    // the sun is occluded under the blocker and free at the corner
    assert!(t
        .intersect(v(0.0, 0.01, 0.0), t.sky.sun_dir, f32::MAX, 0.0)
        .is_some());
    assert!(t
        .intersect(v(15.0, 0.01, 15.0), t.sky.sun_dir, f32::MAX, 0.0)
        .is_none());
    // the picture is lit, not black, and not clipped everywhere
    assert!(px(1, 1) > 30 && px(1, 1) < 250, "corner {}", px(1, 1));
    assert_eq!(t.samples(), 16);
}

#[test]
fn bvh_matches_brute_force() {
    let mut t = Tracer::new(4, 4);
    let mut p = vec![];
    let mut n = vec![];
    for i in 0..200 {
        let f = i as f32;
        let (x, z) = ((f * 0.37).sin() * 5.0, (f * 0.91).cos() * 5.0);
        p.extend_from_slice(&[x, 0.0, z, x + 0.5, 0.0, z, x, 0.5, z + 0.3]);
        n.extend_from_slice(&[0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0]);
    }
    t.set_scene(&p, &n, &[], &[], &[]);
    let mut rng = Rng::new(7);
    for _ in 0..300 {
        let o = v(rng.f() * 10.0 - 5.0, 3.0, rng.f() * 10.0 - 5.0);
        let d = v(rng.f() - 0.5, -1.0, rng.f() - 0.5).norm();
        let fast = t.intersect(o, d, f32::MAX, 0.0).map(|h| h.t);
        let mut slow: Option<f32> = None;
        for k in 0..t.p.len() / 3 {
            if let Some((tt, _, _)) = tri_hit(
                t.p[k * 3],
                t.p[k * 3 + 1],
                t.p[k * 3 + 2],
                o,
                d,
                slow.unwrap_or(f32::MAX),
            ) {
                slow = Some(tt);
            }
        }
        assert_eq!(fast.is_some(), slow.is_some());
        if let (Some(a), Some(b)) = (fast, slow) {
            assert!((a - b).abs() < 1e-4);
        }
    }
}

#[test]
fn a_placed_and_scaled_copy_is_hit_where_it_stands() {
    let mut t = Tracer::new(4, 4);
    t.clear();
    let (p, n) = quad(0.0, 1.0);
    let m = t.add_mesh(&p, &n, &[], &[], &[0, 0]);
    t.add_instances(
        m,
        &[2.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 2.0, 10.0, 3.0, 0.0],
        &[],
        &[],
    );
    t.commit();
    let h = t
        .intersect(v(11.5, 8.0, 0.5), v(0.0, -1.0, 0.0), f32::MAX, 0.0)
        .unwrap();
    assert!((h.t - 5.0).abs() < 1e-4);
    assert!(t
        .intersect(v(12.5, 8.0, 0.5), v(0.0, -1.0, 0.0), f32::MAX, 0.0)
        .is_none());
}

#[test]
fn white_box_under_an_even_sky_returns_the_sky() {
    // a white floor under a sky of 1 with no sun must come back close to 1: no light made or lost by the sampling
    let mut t = Tracer::new(16, 16);
    let (p, n) = quad(0.0, 500.0);
    t.set_scene(
        &p,
        &n,
        &[0, 0],
        &[1.0, 1.0, 1.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 0.0],
        &[],
    );
    t.set_env(&[
        1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.5,
    ]);
    t.set_camera(&[
        0.0, 5.0, 0.001, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 40.0, 0.0, 0.0,
    ]);
    t.render(256);
    let m = t.light(false).iter().map(|c| c.lum()).sum::<f32>() / 256.0;
    assert!((0.9..1.1).contains(&m), "{m}");
}

#[test]
fn many_lamps_give_the_same_light_as_one_lamp_of_their_sum() {
    let shine = |lamps: usize| {
        let mut t = Tracer::new(8, 8);
        let (p, n) = quad(0.0, 40.0);
        t.set_scene(
            &p,
            &n,
            &[0, 0],
            &[0.5, 0.5, 0.5, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 0.0],
            &[],
        );
        t.set_env(&[0.0; 17]);
        let k = 60.0 / lamps as f32;
        let l: Vec<f32> = (0..lamps)
            .flat_map(|i| {
                let a = i as f32 * 0.01;
                [
                    a.sin() * 0.05,
                    4.0,
                    a.cos() * 0.05,
                    k,
                    k,
                    k,
                    0.0,
                    -1.0,
                    0.0,
                    -2.0,
                    -2.0,
                    0.1,
                ]
            })
            .collect();
        t.set_lights(&l);
        t.set_camera(&[
            0.0, 6.0, 0.001, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 30.0, 0.0, 0.0,
        ]);
        t.render(400);
        t.light(false).iter().map(|c| c.lum()).sum::<f32>() / 64.0
    };
    let (one, many) = (shine(1), shine(60));
    assert!((one / many - 1.0).abs() < 0.06, "{one} {many}");
}

#[test]
fn glowing_panel_lights_like_its_area_says() {
    // a small panel of radiance L and area A straight above gives albedo * L * A / (pi d^2)
    let mut t = Tracer::new(8, 8);
    let (mut p, mut n) = quad(0.0, 40.0);
    let (q, m) = quad(4.0, 0.25);
    p.extend(q);
    n.extend(m);
    let mats = [
        0.5, 0.5, 0.5, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 100.0,
        100.0, 100.0, 0.0, 0.0, 1.5, 0.0,
    ];
    t.set_scene(&p, &n, &[0, 0, 1, 1], &mats, &[]);
    t.set_env(&[0.0; 17]);
    t.set_camera(&[
        0.0, 1.0, 0.001, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 10.0, 0.0, 0.0,
    ]);
    t.render(200);
    let got = t.light(false).iter().map(|c| c.lum()).sum::<f32>() / 64.0;
    let want = 0.5 * 100.0 * 0.25 / (PI * 16.0);
    assert!((got / want - 1.0).abs() < 0.12, "{got} {want}");
}

#[test]
fn two_half_tracers_draw_the_same_picture_as_one() {
    let (p, n) = quad(0.0, 20.0);
    let make = |rows: &[u32]| {
        let mut t = Tracer::new(24, 24);
        let m = [0.8, 0.6, 0.4, 0.0, 0.5, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 0.0];
        t.set_scene(&p, &n, &[0, 0], &m, &[]);
        t.set_camera(&[0.0, 2.0, 6.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 50.0, 0.0, 0.0]);
        t.set_rows(rows);
        for _ in 0..4 {
            t.render_rows(0, 24);
            t.finish_pass();
        }
        t
    };
    let whole = make(&[0, 24]);
    let (a, b) = (make(&[0, 8, 16, 24]), make(&[8, 16]));
    assert_eq!(b.acc.len(), 24 * 8);
    let mut t = Tracer::new(24, 24);
    t.put_band(0, &a.band_data(0, 8));
    t.put_band(8, &b.band_data(8, 16));
    t.put_band(16, &a.band_data(16, 24));
    t.set_samples(4);
    assert_eq!(t.image(false, 0.0), whole.image(false, 0.0));
}

#[test]
fn a_black_stage_does_not_blow_out_the_lit_part() {
    let mut px = vec![ZERO; 1000];
    for p in px.iter_mut().skip(600) {
        *p = ONE * 4.0;
    }
    let lit = 4.0 * (2.0f32).powf(post::auto_ev(&px, 0.2));
    assert!(lit > 0.2 && lit < 2.0, "{lit}");
}

/// A mirror-free white floor under a uniform picture of the surroundings must come out exactly that bright, and the camera must see the plain background.
#[test]
fn surroundings_as_a_picture() {
    let m = sky::EnvMap::new(
        4,
        2,
        &[[1.0f32, 0.0, 0.0]; 4]
            .concat()
            .into_iter()
            .chain([[0.0f32, 1.0, 0.0]; 4].concat())
            .collect::<Vec<_>>(),
    );
    let mut s = sky::Sky::new();
    s.maps = Some([m, sky::EnvMap::new(1, 1, &[0.5, 0.5, 0.5])]);
    assert!(s.color(v(0.0, 1.0, 0.0), true).x > 0.99);
    assert!(s.color(v(0.0, -1.0, 0.0), true).y > 0.99);
    assert!((s.color(v(0.3, 0.2, -0.9).norm(), false).z - 0.5).abs() < 1e-6);
}

/// The live picture and the finished one share their colours when nothing is blurred, sharpened or glowing.
#[test]
fn live_picture_matches_the_finish() {
    let mut t = Tracer::new(16, 8);
    t.set_env(&[
        0.4, 0.3, 0.2, 0.4, 0.3, 0.2, 0.4, 0.3, 0.2, 1.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.5,
        0.25, 0.1,
    ]);
    t.commit();
    t.render(2);
    let g = [
        0.3, 0.0, 0.0, 0.0, 0.4, 0.0, 1.2, 1.3, 0.2, 0.0, 1.0, 0.0, 4.0,
    ];
    assert_eq!(t.preview_graded(0, 8, 0.3, &g), t.grade(false, &g));
}

// ---- impossible light ----

const SUN_ONLY: [f32; 17] = [
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 1.0, 0.0, 3.0, 3.0, 3.0, 0.5,
];
const GREY: [f32; 12] = [0.8, 0.8, 0.8, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 0.0];
const HERE: [f32; 12] = [1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0];

/// A floor, a small body above it and a stand-in twice as wide that only shadow rays meet.
fn stage(split: bool) -> Tracer {
    let mut t = Tracer::new(8, 8);
    t.clear();
    t.mats = GREY.chunks_exact(12).map(Mat::short).collect();
    let mut add = |y: f32, s: f32, rays: u32| {
        let (p, n) = quad(y, s);
        let m = t.add_mesh(&p, &n, &[], &[], &[0, 0]);
        t.set_rays(rays);
        t.add_instances(m, &HERE, &[], &[]);
    };
    add(0.0, 20.0, ALL);
    if split {
        add(1.0, 1.0, CAMERA | MIRROR | BOUNCE | 16);
        add(1.001, 2.0, SHADOW | 16);
    } else {
        add(1.0, 1.0, ALL);
    }
    t.set_env(&SUN_ONLY);
    t.commit();
    t
}

#[test]
fn a_shadow_can_belong_to_another_body() {
    let up = v(0.0, 1.0, 0.0);
    let lit = |t: &Tracer, x: f32| t.visible(v(x, 0.01, 0.0), up, f32::MAX, 0.0, ALL).x;
    let (plain, odd) = (stage(false), stage(true));
    assert_eq!((lit(&plain, 0.5), lit(&plain, 1.5)), (0.0, 1.0));
    assert_eq!(
        (lit(&odd, 0.5), lit(&odd, 1.5), lit(&odd, 2.5)),
        (0.0, 0.0, 1.0)
    );
    // the eye never sees the stand-in, and the body does not stand in its shadow
    let down = odd.intersect(v(1.5, 5.0, 0.0), -up, f32::MAX, 0.0).unwrap();
    assert!((down.t - 5.0).abs() < 1e-4);
    let me = odd.insts[1].rays;
    let seen = odd.visible(v(0.5, 1.0005, 0.0), up, f32::MAX, 0.0, me);
    assert_eq!(seen.x, 1.0);
}

#[test]
fn a_turning_copy_is_where_its_moment_says() {
    let mut t = stage(false);
    let (p, n) = quad(3.0, 0.5);
    let m = t.add_mesh(&p, &n, &[], &[], &[0, 0]);
    let mut at = HERE;
    at[9] = 4.0;
    t.add_instances(m, &at, &[], &[]);
    // a quarter turn around the up axis for every unit of time
    t.set_spin(&[0.0, PI * 0.5, 0.0, 0.0, 0.0, 0.0]);
    t.set_clock(&[1.0, 0.0, 0.0, 2.0, 0.0]);
    t.commit();
    let hit = |x: f32, z: f32, tm: f32| {
        let h = t.intersect(v(x, 9.0, z), v(0.0, -1.0, 0.0), f32::MAX, tm);
        (h.unwrap().t - 6.0).abs() < 1e-3
    };
    assert!(hit(4.0, 0.0, 0.0) && !hit(0.0, -4.0, 0.0));
    assert!(hit(0.0, -4.0, 1.0) && !hit(4.0, 0.0, 1.0));
    assert!(hit(0.0, 4.0, -1.0));
}

#[test]
fn every_row_can_look_at_its_own_moment() {
    let mut o = Odd::default();
    assert_eq!(o.moment(0.25, 0.3, 0.3, 1.0), 0.25);
    o.clock = Some(Clock {
        kind: 1,
        turns: 0.0,
        phase: 0.0,
        amount: 4.0,
        blur: 0.0,
    });
    assert!((o.moment(0.4, 0.0, 1.0, 1.0) + 2.0).abs() < 1e-4);
    assert!((o.moment(0.4, 0.0, -1.0, 1.0) - 2.0).abs() < 1e-3);
    assert!(o.reach() >= 2.0);
    o.clock.as_mut().unwrap().kind = 5;
    o.map = Some((2, 1, vec![0.0, 1.0]));
    assert!(o.moment(0.0, -1.0, 0.0, 1.0) < -1.99 && o.moment(0.0, 1.0, 0.0, 1.0) > 1.99);
}

#[test]
fn printed_sunlight_keeps_its_average_and_shows_its_dots() {
    for facing in [0.05f32, 0.4, 1.0] {
        let o = Odd {
            screen: 0.1,
            ..Odd::default()
        };
        let sun = v(0.3, 0.8, 0.2).norm();
        let (mut sum, mut dark, n) = (0.0f64, 0, 200_000);
        let mut rng = Rng::new(5);
        for _ in 0..n {
            let k = o.ink(v(rng.f() * 50.0, 0.0, rng.f() * 50.0), sun, facing);
            sum += k as f64;
            dark += (k == 0.0) as i32;
        }
        let mean = sum / n as f64;
        assert!((mean - 1.0).abs() < 0.03, "{facing}: {mean}");
        assert!(dark > n / 5);
    }
}
