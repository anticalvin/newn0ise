//! Low-discrepancy sampling: hash-based Owen-scrambled Sobol pairs (Burley 2020), padded per dimension.
//! Neighbouring samples of one pixel cover the light, lens and lobe evenly, so the same sample count is visibly cleaner than white noise.

use crate::math::hash_u;

pub struct Rng {
    idx: u32,
    seed: u32,
    dim: u32,
}

fn lk(mut x: u32, seed: u32) -> u32 {
    x = x.wrapping_add(seed);
    x ^= x.wrapping_mul(0x6c50_b47c);
    x ^= x.wrapping_mul(0xb82f_1e52);
    x ^= x.wrapping_mul(0xc7af_e638);
    x ^ x.wrapping_mul(0x8d22_f6e6)
}
fn nested(x: u32, seed: u32) -> u32 {
    lk(x.reverse_bits(), seed).reverse_bits()
}
/// The second Sobol dimension is the bit-reversed Pascal matrix product, done in five folds.
fn pascal(mut i: u32) -> u32 {
    i ^= (i >> 16) & 0x0000_ffff;
    i ^= (i >> 8) & 0x00ff_00ff;
    i ^= (i >> 4) & 0x0f0f_0f0f;
    i ^= (i >> 2) & 0x3333_3333;
    i ^ ((i >> 1) & 0x5555_5555)
}
fn unit(x: u32) -> f32 {
    (x >> 8) as f32 / 16_777_216.0
}

impl Rng {
    /// `pixel` picks the scramble, `idx` the sample of that pixel.
    pub fn at(pixel: u32, frame: u32, idx: u32) -> Rng {
        Rng {
            idx,
            seed: hash_u(pixel ^ hash_u(frame.wrapping_mul(0x9e37_79b9) ^ 0x51)),
            dim: 0,
        }
    }
    #[cfg(test)]
    pub fn new(seed: u32) -> Rng {
        Rng::at(seed, 1, 0)
    }
    /// A stratified pair.
    pub fn f2(&mut self) -> (f32, f32) {
        self.dim += 1;
        let s = hash_u(self.seed ^ self.dim.wrapping_mul(0x9e37_79b9));
        let i = nested(self.idx, s);
        (
            unit(lk(i, hash_u(s ^ 0xa511_e9b3)).reverse_bits()),
            unit(lk(pascal(i), hash_u(s ^ 0x63d8_3595)).reverse_bits()),
        )
    }
    pub fn f(&mut self) -> f32 {
        self.dim += 1;
        let s = hash_u(self.seed ^ self.dim.wrapping_mul(0x9e37_79b9));
        unit(lk(nested(self.idx, s), hash_u(s ^ 0xa511_e9b3)).reverse_bits())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn sixteen_samples_fill_every_cell_of_a_4x4_grid() {
        for px in 0..40 {
            for dim in 0..3 {
                let mut seen = [0; 16];
                for i in 0..16 {
                    let mut r = Rng::at(px, 0, i);
                    for _ in 0..dim {
                        r.f();
                    }
                    let (a, b) = r.f2();
                    seen[(a * 4.0) as usize * 4 + (b * 4.0) as usize] += 1;
                }
                assert!(seen.iter().all(|n| *n == 1), "{seen:?}");
            }
        }
    }
}
