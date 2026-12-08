//! Content-addressed byte store: identical bytes are stored once and reference counted, so importing the same texture or
//! mesh twice costs nothing. Hash is FNV-1a 64 over the bytes (collisions are checked by length and a full compare).
use crate::slots::{Handle, Slots};
use std::collections::HashMap;

struct Entry {
    hash: u64,
    bytes: Vec<u8>,
    refs: u32,
}
#[derive(Default)]
pub struct ByteStore {
    slots: Slots,
    entries: Vec<Option<Entry>>,
    by_hash: HashMap<u64, Vec<Handle>>,
}

pub fn fnv1a(bytes: &[u8]) -> u64 {
    let mut h = 0xcbf29ce484222325u64;
    for &b in bytes {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

impl ByteStore {
    pub fn new() -> Self {
        Self::default()
    }
    /// Insert (or add a reference to an identical resource) and return its handle.
    pub fn insert(&mut self, bytes: &[u8]) -> Handle {
        let hash = fnv1a(bytes);
        if let Some(list) = self.by_hash.get(&hash) {
            for &h in list {
                if let Some(e) = self.entries[h.index()].as_mut() {
                    if e.bytes == bytes {
                        e.refs += 1;
                        return h;
                    }
                }
            }
        }
        let h = self.slots.alloc();
        if h.index() >= self.entries.len() {
            self.entries.resize_with(h.index() + 1, || None);
        }
        self.entries[h.index()] = Some(Entry {
            hash,
            bytes: bytes.to_vec(),
            refs: 1,
        });
        self.by_hash.entry(hash).or_default().push(h);
        h
    }
    pub fn get(&self, h: Handle) -> Option<&[u8]> {
        if self.slots.is_alive(h) {
            self.entries[h.index()].as_ref().map(|e| e.bytes.as_slice())
        } else {
            None
        }
    }
    /// Drop one reference; the bytes are freed with the last one. Returns true when the resource was released.
    pub fn release(&mut self, h: Handle) -> bool {
        if !self.slots.is_alive(h) {
            return false;
        }
        let e = self.entries[h.index()].as_mut().unwrap();
        e.refs -= 1;
        if e.refs > 0 {
            return false;
        }
        let hash = e.hash;
        self.entries[h.index()] = None;
        self.slots.free(h);
        if let Some(l) = self.by_hash.get_mut(&hash) {
            l.retain(|x| *x != h);
            if l.is_empty() {
                self.by_hash.remove(&hash);
            }
        }
        true
    }
    pub fn len(&self) -> usize {
        self.slots.len()
    }
    pub fn is_empty(&self) -> bool {
        self.slots.is_empty()
    }
    pub fn bytes_used(&self) -> usize {
        self.entries.iter().flatten().map(|e| e.bytes.len()).sum()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dedupes_and_refcounts() {
        let mut s = ByteStore::new();
        let a = s.insert(b"hello");
        let b = s.insert(b"hello");
        let c = s.insert(b"world");
        assert_eq!(a, b);
        assert_ne!(a, c);
        assert_eq!(s.len(), 2);
        assert!(!s.release(a));
        assert!(s.get(a).is_some());
        assert!(s.release(a));
        assert!(s.get(a).is_none());
        assert_eq!(s.bytes_used(), 5);
    }
}
