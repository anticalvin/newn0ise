//! Entity transform store: structure-of-arrays with generational handles, a parent hierarchy, batched world-matrix update,
//! and sphere-vs-frustum culling that gathers visible instance matrices into a contiguous buffer. Plain data only; it
//! (de)serializes to the same plain-JSON entity shape the app saves.
use glam::{Mat4, Quat, Vec3, Vec4};
use n0_assets::{Handle, Slots};
use serde::{Deserialize, Serialize};

const NO_PARENT: u32 = u32::MAX;

#[derive(Default)]
pub struct Scene {
    slots: Slots,
    pos: Vec<Vec3>,
    rot: Vec<Quat>,
    scl: Vec<Vec3>,
    radius: Vec<f32>,
    parent: Vec<u32>,
    world: Vec<Mat4>,
    order: Vec<u32>,
    order_dirty: bool,
    dirty: Vec<bool>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct EntityRecord {
    pub id: u32,
    pub parent: Option<u32>,
    pub pos: [f32; 3],
    pub rot: [f32; 4],
    pub scl: [f32; 3],
    pub radius: f32,
}

impl Scene {
    pub fn new() -> Self {
        Self::default()
    }
    pub fn len(&self) -> usize {
        self.slots.len()
    }
    pub fn is_empty(&self) -> bool {
        self.slots.is_empty()
    }
    pub fn capacity(&self) -> usize {
        self.slots.capacity()
    }
    pub fn is_alive(&self, h: Handle) -> bool {
        self.slots.is_alive(h)
    }

    pub fn create(&mut self, pos: Vec3, rot: Quat, scl: Vec3, radius: f32) -> Handle {
        let h = self.slots.alloc();
        let i = h.index();
        if i == self.pos.len() {
            self.pos.push(pos);
            self.rot.push(rot);
            self.scl.push(scl);
            self.radius.push(radius);
            self.parent.push(NO_PARENT);
            self.world.push(Mat4::IDENTITY);
            self.dirty.push(true);
        } else {
            self.pos[i] = pos;
            self.rot[i] = rot;
            self.scl[i] = scl;
            self.radius[i] = radius;
            self.parent[i] = NO_PARENT;
            self.dirty[i] = true;
        }
        self.order_dirty = true;
        h
    }
    /// Destroy an entity. Its children are re-parented to the root, keeping their local transforms.
    pub fn destroy(&mut self, h: Handle) -> bool {
        if !self.slots.free(h) {
            return false;
        }
        let i = h.index() as u32;
        for k in 0..self.parent.len() {
            if self.parent[k] == i && self.slots.live(k) {
                self.parent[k] = NO_PARENT;
                self.dirty[k] = true;
            }
        }
        self.order_dirty = true;
        true
    }
    pub fn set_transform(&mut self, h: Handle, pos: Vec3, rot: Quat, scl: Vec3) -> bool {
        if !self.slots.is_alive(h) {
            return false;
        }
        let i = h.index();
        self.pos[i] = pos;
        self.rot[i] = rot;
        self.scl[i] = scl;
        self.dirty[i] = true;
        true
    }
    /// Re-parent `h` under `parent` (None for the root). Rejects dead handles and cycles.
    pub fn set_parent(&mut self, h: Handle, parent: Option<Handle>) -> bool {
        if !self.slots.is_alive(h) {
            return false;
        }
        let p = match parent {
            None => NO_PARENT,
            Some(p) => {
                if !self.slots.is_alive(p) {
                    return false;
                }
                let mut a = p.index() as u32;
                while a != NO_PARENT {
                    if a as usize == h.index() {
                        return false;
                    }
                    a = self.parent[a as usize];
                }
                p.index() as u32
            }
        };
        self.parent[h.index()] = p;
        self.dirty[h.index()] = true;
        self.order_dirty = true;
        true
    }
    pub fn local_position(&self, h: Handle) -> Option<Vec3> {
        self.slots.is_alive(h).then(|| self.pos[h.index()])
    }
    pub fn world_matrix(&self, h: Handle) -> Option<Mat4> {
        self.slots.is_alive(h).then(|| self.world[h.index()])
    }

    fn rebuild_order(&mut self) {
        // depth-sorted live indices so a parent is always processed before its children
        let n = self.parent.len();
        let mut depth = vec![0u16; n];
        self.order.clear();
        for i in 0..n {
            if !self.slots.live(i) {
                continue;
            }
            let (mut d, mut a) = (0u16, self.parent[i]);
            while a != NO_PARENT {
                d += 1;
                a = self.parent[a as usize];
            }
            depth[i] = d;
            self.order.push(i as u32);
        }
        self.order.sort_by_key(|&i| depth[i as usize]);
        self.order_dirty = false;
    }
    /// Recompute world matrices for every dirty entity and its descendants. Returns how many matrices were recomputed.
    pub fn update_world(&mut self) -> usize {
        if self.order_dirty {
            self.rebuild_order();
        }
        let mut count = 0;
        for k in 0..self.order.len() {
            let i = self.order[k] as usize;
            let p = self.parent[i];
            if !(self.dirty[i] || (p != NO_PARENT && self.dirty[p as usize])) {
                continue;
            }
            let local =
                Mat4::from_scale_rotation_translation(self.scl[i], self.rot[i], self.pos[i]);
            self.world[i] = if p == NO_PARENT {
                local
            } else {
                self.world[p as usize] * local
            };
            count += 1;
            // mark so children (later in the order) see the change, cleared once everyone has been visited
            self.dirty[i] = true;
        }
        // children read their parent's flag during this pass; clear only afterwards
        for k in 0..self.order.len() {
            self.dirty[self.order[k] as usize] = false;
        }
        count
    }
    /// Gather world matrices of entities whose bounding sphere intersects the frustum of `view_proj` (call `update_world` first).
    /// Writes column-major matrices into `out` (16 floats each) and returns the visible count (limited by `out` capacity).
    pub fn cull_into(&self, view_proj: &Mat4, out: &mut [f32]) -> usize {
        let m = view_proj.to_cols_array_2d();
        let row = |r: usize| Vec4::new(m[0][r], m[1][r], m[2][r], m[3][r]);
        let (r0, r1, r2, r3) = (row(0), row(1), row(2), row(3));
        let planes = [r3 + r0, r3 - r0, r3 + r1, r3 - r1, r3 + r2, r3 - r2]
            .map(|p| p / p.truncate().length());
        let (mut n, cap) = (0usize, out.len() / 16);
        'outer: for &i in &self.order {
            let i = i as usize;
            let w = &self.world[i];
            let c = w.w_axis.truncate();
            let s = self.radius[i]
                * w.x_axis
                    .truncate()
                    .length()
                    .max(w.y_axis.truncate().length())
                    .max(w.z_axis.truncate().length());
            for p in &planes {
                if p.truncate().dot(c) + p.w < -s {
                    continue 'outer;
                }
            }
            if n == cap {
                break;
            }
            out[n * 16..n * 16 + 16].copy_from_slice(&w.to_cols_array());
            n += 1;
        }
        n
    }
    pub fn to_json(&self) -> String {
        let recs: Vec<EntityRecord> = (0..self.parent.len())
            .filter(|&i| self.slots.live(i))
            .map(|i| EntityRecord {
                id: self.slots.handle_at(i).0,
                parent: (self.parent[i] != NO_PARENT)
                    .then(|| self.slots.handle_at(self.parent[i] as usize).0),
                pos: self.pos[i].to_array(),
                rot: self.rot[i].to_array(),
                scl: self.scl[i].to_array(),
                radius: self.radius[i],
            })
            .collect();
        serde_json::to_string(&recs).unwrap_or_else(|_| "[]".into())
    }
    /// Replace the scene from JSON. Handles are reassigned; the returned map is `(old id, new handle)`.
    pub fn load_json(&mut self, json: &str) -> Result<Vec<(u32, Handle)>, String> {
        let recs: Vec<EntityRecord> = serde_json::from_str(json).map_err(|e| e.to_string())?;
        *self = Scene::new();
        let mut map = Vec::with_capacity(recs.len());
        for r in &recs {
            let h = self.create(
                r.pos.into(),
                Quat::from_array(r.rot),
                r.scl.into(),
                r.radius,
            );
            map.push((r.id, h));
        }
        for r in &recs {
            if let Some(p) = r.parent {
                let (c, par) = (
                    map.iter().find(|m| m.0 == r.id).map(|m| m.1),
                    map.iter().find(|m| m.0 == p).map(|m| m.1),
                );
                if let (Some(c), Some(par)) = (c, par) {
                    self.set_parent(c, Some(par));
                }
            }
        }
        Ok(map)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn child_follows_parent() {
        let mut s = Scene::new();
        let a = s.create(Vec3::new(10.0, 0.0, 0.0), Quat::IDENTITY, Vec3::ONE, 1.0);
        let b = s.create(Vec3::new(0.0, 5.0, 0.0), Quat::IDENTITY, Vec3::ONE, 1.0);
        assert!(s.set_parent(b, Some(a)));
        assert!(!s.set_parent(a, Some(b))); // cycle rejected
        s.update_world();
        assert_eq!(
            s.world_matrix(b).unwrap().w_axis.truncate(),
            Vec3::new(10.0, 5.0, 0.0)
        );
        s.set_transform(a, Vec3::new(-3.0, 0.0, 0.0), Quat::IDENTITY, Vec3::ONE);
        assert_eq!(s.update_world(), 2);
        assert_eq!(
            s.world_matrix(b).unwrap().w_axis.truncate(),
            Vec3::new(-3.0, 5.0, 0.0)
        );
        assert_eq!(s.update_world(), 0);
    }
    #[test]
    fn culling_keeps_only_visible() {
        let mut s = Scene::new();
        s.create(Vec3::new(0.0, 0.0, -10.0), Quat::IDENTITY, Vec3::ONE, 1.0);
        s.create(Vec3::new(0.0, 0.0, 50.0), Quat::IDENTITY, Vec3::ONE, 1.0);
        s.create(Vec3::new(500.0, 0.0, -10.0), Quat::IDENTITY, Vec3::ONE, 1.0);
        s.update_world();
        let vp = Mat4::perspective_rh(1.0, 1.0, 0.1, 100.0);
        let mut out = vec![0f32; 16 * 8];
        assert_eq!(s.cull_into(&vp, &mut out), 1);
    }
    #[test]
    fn json_roundtrip_and_stale() {
        let mut s = Scene::new();
        let a = s.create(Vec3::new(1.0, 2.0, 3.0), Quat::IDENTITY, Vec3::ONE, 2.0);
        let b = s.create(Vec3::ZERO, Quat::IDENTITY, Vec3::ONE, 1.0);
        s.set_parent(b, Some(a));
        let j = s.to_json();
        let mut t = Scene::new();
        let m = t.load_json(&j).unwrap();
        assert_eq!(m.len(), 2);
        assert_eq!(t.len(), 2);
        assert_eq!(t.to_json(), j);
        s.destroy(a);
        assert!(!s.is_alive(a));
        assert!(!s.set_transform(a, Vec3::ZERO, Quat::IDENTITY, Vec3::ONE));
    }
}
