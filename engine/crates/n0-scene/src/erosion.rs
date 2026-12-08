//! Thermal (talus) erosion on the heightfield. This is the CPU reference and fallback for the WGSL compute kernel in
//! `n0-render`: both use the same gather formulation (each cell reads its four neighbours and writes only itself), so the two
//! produce the same numbers and the GPU version needs no atomics. Rim cells are fixed (they are sea).
use crate::terrain::{N, W};

pub const K: f32 = 0.15;

pub fn step(src: &[f32], dst: &mut [f32], talus: f32) {
    dst.copy_from_slice(src);
    for j in 1..N {
        for i in 1..N {
            let id = j * W + i;
            let c = src[id];
            let mut delta = 0.0f32;
            for nb in [src[id - 1], src[id + 1], src[id - W], src[id + W]] {
                let d = c - nb;
                if d > talus {
                    delta -= (d - talus) * K
                } else if -d > talus {
                    delta += (-d - talus) * K
                }
            }
            dst[id] = c + delta;
        }
    }
}

/// Run `iterations` steps in place, using `scratch` (same length) as the ping-pong partner.
pub fn thermal(h: &mut [f32], scratch: &mut [f32], iterations: u32, talus: f32) {
    for _ in 0..iterations {
        step(h, scratch, talus);
        h.copy_from_slice(scratch);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn flattens_a_spike_and_conserves_mass_inside() {
        let mut h = vec![0f32; W * W];
        h[128 * W + 128] = 10.0;
        let mut s = h.clone();
        thermal(&mut h, &mut s, 30, 0.2);
        assert!(h[128 * W + 128] < 10.0);
        let sum: f32 = h.iter().sum();
        assert!((sum - 10.0).abs() < 1e-2, "{sum}");
    }
}
