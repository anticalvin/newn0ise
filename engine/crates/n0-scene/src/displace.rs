//! Height-map displacement of a triangle mesh: one bounded job on full buffers (no per-vertex calls).
//! Each vertex moves along its own direction `dir` by `amount * sample(uv)`, then smooth normals are rebuilt from the triangles.
//! The JS fallback in `src/assetlink/displace.js` is the same algorithm line for line; the browser test compares them.

pub const MAX_VERTS: usize = 1 << 20;
pub const MAX_TRIS: usize = 1 << 21;
pub const MAX_SAMPLES: usize = 1 << 22;

#[derive(Debug, PartialEq)]
pub enum DisplaceError {
    Shape(&'static str),
    TooBig(&'static str),
    BadIndex,
}

impl DisplaceError {
    pub fn message(&self) -> &'static str {
        match self {
            DisplaceError::Shape(m) | DisplaceError::TooBig(m) => m,
            DisplaceError::BadIndex => "a triangle index points past the last vertex",
        }
    }
}

/// Bilinear sample of a `w` x `h` map at uv in 0..1 (clamped, v runs down the rows).
#[inline]
pub fn sample(map: &[f32], w: usize, h: usize, u: f32, v: f32) -> f32 {
    let x = u.clamp(0.0, 1.0) * (w - 1) as f32;
    let y = v.clamp(0.0, 1.0) * (h - 1) as f32;
    let x0 = (x.floor() as usize).min(w - 1);
    let y0 = (y.floor() as usize).min(h - 1);
    let x1 = (x0 + 1).min(w - 1);
    let y1 = (y0 + 1).min(h - 1);
    let fx = x - x0 as f32;
    let fy = y - y0 as f32;
    let a = map[y0 * w + x0] + (map[y0 * w + x1] - map[y0 * w + x0]) * fx;
    let b = map[y1 * w + x0] + (map[y1 * w + x1] - map[y1 * w + x0]) * fx;
    a + (b - a) * fy
}

/// `pos`, `dir`: 3 floats per vertex; `uv`: 2 per vertex; `idx`: 3 per triangle; `map`: `w * h` samples.
/// Writes displaced positions and unit normals into `out_pos` and `out_nor` (3 floats per vertex).
#[allow(clippy::too_many_arguments)]
pub fn displace(
    pos: &[f32],
    dir: &[f32],
    uv: &[f32],
    idx: &[u32],
    map: &[f32],
    w: usize,
    h: usize,
    amount: f32,
    out_pos: &mut [f32],
    out_nor: &mut [f32],
) -> Result<(), DisplaceError> {
    let n = pos.len() / 3;
    if !pos.len().is_multiple_of(3)
        || dir.len() != pos.len()
        || uv.len() != n * 2
        || !idx.len().is_multiple_of(3)
    {
        return Err(DisplaceError::Shape("mesh buffers have mismatched lengths"));
    }
    if out_pos.len() != pos.len() || out_nor.len() != pos.len() {
        return Err(DisplaceError::Shape(
            "output buffers must match the vertex count",
        ));
    }
    if w < 2 || h < 2 || map.len() != w * h {
        return Err(DisplaceError::Shape(
            "height map needs at least 2x2 samples and w*h values",
        ));
    }
    if n > MAX_VERTS || idx.len() / 3 > MAX_TRIS {
        return Err(DisplaceError::TooBig(
            "mesh is over the displacement limit (1M vertices, 2M triangles)",
        ));
    }
    if map.len() > MAX_SAMPLES {
        return Err(DisplaceError::TooBig("height map is over 4M samples"));
    }
    if idx.iter().any(|&i| i as usize >= n) {
        return Err(DisplaceError::BadIndex);
    }
    for i in 0..n {
        let s = sample(map, w, h, uv[i * 2], uv[i * 2 + 1]) * amount;
        for k in 0..3 {
            out_pos[i * 3 + k] = pos[i * 3 + k] + dir[i * 3 + k] * s;
        }
    }
    out_nor.fill(0.0);
    for t in idx.as_chunks::<3>().0 {
        let (a, b, c) = (t[0] as usize * 3, t[1] as usize * 3, t[2] as usize * 3);
        let ux = out_pos[b] - out_pos[a];
        let uy = out_pos[b + 1] - out_pos[a + 1];
        let uz = out_pos[b + 2] - out_pos[a + 2];
        let vx = out_pos[c] - out_pos[a];
        let vy = out_pos[c + 1] - out_pos[a + 1];
        let vz = out_pos[c + 2] - out_pos[a + 2];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        for o in [a, b, c] {
            out_nor[o] += nx;
            out_nor[o + 1] += ny;
            out_nor[o + 2] += nz;
        }
    }
    for i in 0..n {
        let (x, y, z) = (out_nor[i * 3], out_nor[i * 3 + 1], out_nor[i * 3 + 2]);
        let l = (x * x + y * y + z * z).sqrt();
        let l = if l > 0.0 { l } else { 1.0 };
        out_nor[i * 3] = x / l;
        out_nor[i * 3 + 1] = y / l;
        out_nor[i * 3 + 2] = z / l;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flat_quad_lifts_and_keeps_up_normal() {
        let pos = [0., 0., 0., 1., 0., 0., 1., 0., 1., 0., 0., 1.];
        let dir = [0., 1., 0., 0., 1., 0., 0., 1., 0., 0., 1., 0.];
        let uv = [0., 0., 1., 0., 1., 1., 0., 1.];
        let idx = [0, 2, 1, 0, 3, 2];
        let map = [1.0f32; 4];
        let (mut p, mut n) = ([0.0; 12], [0.0; 12]);
        displace(&pos, &dir, &uv, &idx, &map, 2, 2, 0.5, &mut p, &mut n).unwrap();
        assert!(p.chunks(3).all(|v| (v[1] - 0.5).abs() < 1e-6));
        assert!(n.chunks(3).all(|v| (v[1] - 1.0).abs() < 1e-6));
    }

    #[test]
    fn rejects_bad_input() {
        let (mut p, mut n) = ([0.0; 3], [0.0; 3]);
        assert_eq!(
            displace(
                &[0.; 3],
                &[0.; 3],
                &[0.; 2],
                &[0, 0, 5],
                &[0.; 4],
                2,
                2,
                1.0,
                &mut p,
                &mut n
            ),
            Err(DisplaceError::BadIndex)
        );
        assert!(displace(
            &[0.; 3],
            &[0.; 3],
            &[0.; 2],
            &[],
            &[0.; 3],
            2,
            2,
            1.0,
            &mut p,
            &mut n
        )
        .is_err());
    }
}
