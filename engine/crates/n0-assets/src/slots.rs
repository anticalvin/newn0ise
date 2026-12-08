//! Generational slot allocator. A `Handle` packs a 24-bit index and an 8-bit generation into a `u32`, so it crosses the
//! JS boundary as a plain number and a stale handle is detected instead of aliasing a reused slot.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub struct Handle(pub u32);
impl Handle {
    pub const NONE: Handle = Handle(u32::MAX);
    #[inline]
    pub fn index(self) -> usize {
        (self.0 & 0x00FF_FFFF) as usize
    }
    #[inline]
    pub fn generation(self) -> u8 {
        (self.0 >> 24) as u8
    }
    #[inline]
    fn pack(index: usize, gen: u8) -> Handle {
        Handle(((gen as u32) << 24) | index as u32)
    }
}

#[derive(Default)]
pub struct Slots {
    gens: Vec<u8>,
    live: Vec<bool>,
    free: Vec<u32>,
    count: usize,
}
impl Slots {
    pub fn new() -> Self {
        Self::default()
    }
    /// Allocate a slot. Returns the handle and whether the backing arrays must grow (index == previous capacity).
    pub fn alloc(&mut self) -> Handle {
        self.count += 1;
        if let Some(i) = self.free.pop() {
            self.live[i as usize] = true;
            return Handle::pack(i as usize, self.gens[i as usize]);
        }
        assert!(self.gens.len() < 0x00FF_FFFF, "slot space exhausted");
        self.gens.push(0);
        self.live.push(true);
        Handle::pack(self.gens.len() - 1, 0)
    }
    pub fn free(&mut self, h: Handle) -> bool {
        if !self.is_alive(h) {
            return false;
        }
        let i = h.index();
        self.live[i] = false;
        self.gens[i] = self.gens[i].wrapping_add(1);
        self.free.push(i as u32);
        self.count -= 1;
        true
    }
    #[inline]
    pub fn is_alive(&self, h: Handle) -> bool {
        let i = h.index();
        i < self.gens.len() && self.live[i] && self.gens[i] == h.generation()
    }
    #[inline]
    pub fn capacity(&self) -> usize {
        self.gens.len()
    }
    #[inline]
    pub fn len(&self) -> usize {
        self.count
    }
    #[inline]
    pub fn is_empty(&self) -> bool {
        self.count == 0
    }
    #[inline]
    pub fn live(&self, index: usize) -> bool {
        self.live.get(index).copied().unwrap_or(false)
    }
    pub fn handle_at(&self, index: usize) -> Handle {
        Handle::pack(index, self.gens[index])
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn stale_handles_are_rejected() {
        let mut s = Slots::new();
        let a = s.alloc();
        assert!(s.is_alive(a));
        assert!(s.free(a));
        assert!(!s.is_alive(a));
        let b = s.alloc();
        assert_eq!(a.index(), b.index());
        assert!(s.is_alive(b));
        assert!(!s.is_alive(a));
        assert!(!s.free(a));
    }
}
