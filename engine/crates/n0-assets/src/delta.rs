//! Height delta codec. A terrain save stores only the cells that differ from the seeded base. Layout (little endian), identical
//! to the JS `Terrain.pack` it replaces so existing saves load: `u32 count | u32 index[count] | f32 value[count]`.
pub fn encode(h: &[f32], base: &[f32], eps: f32) -> Vec<u8> {
    assert_eq!(h.len(), base.len());
    let n = h
        .iter()
        .zip(base)
        .filter(|(a, b)| (**a - **b).abs() > eps)
        .count();
    let mut out = Vec::with_capacity(4 + n * 8);
    out.extend_from_slice(&(n as u32).to_le_bytes());
    for (i, (a, b)) in h.iter().zip(base).enumerate() {
        if (a - b).abs() > eps {
            out.extend_from_slice(&(i as u32).to_le_bytes());
        }
    }
    for (a, b) in h.iter().zip(base) {
        if (a - b).abs() > eps {
            out.extend_from_slice(&a.to_le_bytes());
        }
    }
    out
}
/// Apply a delta onto `h`. Returns the number of cells written, or `None` for a malformed buffer (nothing is written).
pub fn apply(bytes: &[u8], h: &mut [f32]) -> Option<usize> {
    if bytes.len() < 4 {
        return None;
    }
    let n = u32::from_le_bytes(bytes[0..4].try_into().ok()?) as usize;
    if bytes.len() < 4usize.checked_add(n.checked_mul(8)?)? {
        return None;
    }
    let (idx, val) = bytes[4..].split_at(n * 4);
    for k in 0..n {
        if u32::from_le_bytes(idx[k * 4..k * 4 + 4].try_into().ok()?) as usize >= h.len() {
            return None;
        }
    }
    for k in 0..n {
        let i = u32::from_le_bytes(idx[k * 4..k * 4 + 4].try_into().ok()?) as usize;
        h[i] = f32::from_le_bytes(val[k * 4..k * 4 + 4].try_into().ok()?);
    }
    Some(n)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn roundtrip_and_rejects_garbage() {
        let base = vec![0.0f32; 100];
        let mut h = base.clone();
        h[3] = 1.5;
        h[99] = -2.0;
        let b = encode(&h, &base, 1e-3);
        assert_eq!(b.len(), 4 + 16);
        let mut out = base.clone();
        assert_eq!(apply(&b, &mut out), Some(2));
        assert_eq!(out, h);
        assert_eq!(apply(&b[..10], &mut out), None);
        let mut small = vec![0.0f32; 10];
        assert_eq!(apply(&b, &mut small), None);
    }
}
