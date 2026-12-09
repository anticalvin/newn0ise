//! Batched binary command stream. JS writes u32 words (floats as bit patterns) into one reusable buffer and the engine
//! executes the whole batch in a single boundary crossing. Layout per command: `[opcode, args...]`.
//!   CREATE        0 | out_slot | px py pz | qx qy qz qw | sx sy sz | radius   (13 words)  -> event Created(out_slot, handle)
//!   DESTROY       1 | handle
//!   SET_TRANSFORM 2 | handle | px py pz | qx qy qz qw | sx sy sz
//!   SET_PARENT    3 | handle | parent handle (u32::MAX = root)
use crate::error::EngineError;
use glam::{Quat, Vec3};
use n0_assets::Handle;
use n0_scene::scene::Scene;

pub const OP_CREATE: u32 = 0;
pub const OP_DESTROY: u32 = 1;
pub const OP_SET_TRANSFORM: u32 = 2;
pub const OP_SET_PARENT: u32 = 3;
/// Event kinds written to the event buffer as `[kind, a, b]` triples.
pub const EV_CREATED: u32 = 1;
pub const EV_STALE: u32 = 2;
pub const EV_ERROR: u32 = 3;

#[inline]
fn f(w: u32) -> f32 {
    f32::from_bits(w)
}

/// Execute a batch. Stops at the first malformed command (reporting its offset); commands before it have run.
/// Stale handles are reported as events and skipped, not as errors, because a handle can legitimately die between frames.
pub fn execute(
    words: &[u32],
    scene: &mut Scene,
    events: &mut Vec<u32>,
) -> Result<usize, EngineError> {
    let (mut i, mut ran) = (0usize, 0usize);
    while i < words.len() {
        let (op, start) = (words[i], i);
        let need = match op {
            OP_CREATE => 13,
            OP_DESTROY => 2,
            OP_SET_TRANSFORM => 12,
            OP_SET_PARENT => 3,
            _ => {
                events.extend([EV_ERROR, start as u32, 0]);
                return Err(EngineError::MalformedCommand { offset: start });
            }
        };
        if i + need > words.len() {
            events.extend([EV_ERROR, start as u32, 0]);
            return Err(EngineError::MalformedCommand { offset: start });
        }
        let a = &words[i + 1..i + need];
        match op {
            OP_CREATE => {
                let h = scene.create(
                    Vec3::new(f(a[1]), f(a[2]), f(a[3])),
                    Quat::from_xyzw(f(a[4]), f(a[5]), f(a[6]), f(a[7])),
                    Vec3::new(f(a[8]), f(a[9]), f(a[10])),
                    f(a[11]),
                );
                events.extend([EV_CREATED, a[0], h.0]);
            }
            OP_DESTROY => {
                if !scene.destroy(Handle(a[0])) {
                    events.extend([EV_STALE, a[0], 0]);
                }
            }
            OP_SET_TRANSFORM => {
                if !scene.set_transform(
                    Handle(a[0]),
                    Vec3::new(f(a[1]), f(a[2]), f(a[3])),
                    Quat::from_xyzw(f(a[4]), f(a[5]), f(a[6]), f(a[7])),
                    Vec3::new(f(a[8]), f(a[9]), f(a[10])),
                ) {
                    events.extend([EV_STALE, a[0], 0]);
                }
            }
            _ => {
                let p = if a[1] == u32::MAX {
                    None
                } else {
                    Some(Handle(a[1]))
                };
                if !scene.set_parent(Handle(a[0]), p) {
                    events.extend([EV_STALE, a[0], a[1]]);
                }
            }
        }
        i += need;
        ran += 1;
    }
    Ok(ran)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn fw(v: f32) -> u32 {
        v.to_bits()
    }
    #[test]
    fn batch_create_move_destroy() {
        let mut s = Scene::new();
        let mut ev = Vec::new();
        let b = [
            OP_CREATE,
            7,
            fw(1.0),
            fw(2.0),
            fw(3.0),
            fw(0.0),
            fw(0.0),
            fw(0.0),
            fw(1.0),
            fw(1.0),
            fw(1.0),
            fw(1.0),
            fw(1.0),
        ];
        assert_eq!(execute(&b, &mut s, &mut ev).unwrap(), 1);
        assert_eq!(ev[0], EV_CREATED);
        assert_eq!(ev[1], 7);
        let h = ev[2];
        assert!(s.is_alive(Handle(h)));
        ev.clear();
        let mv = [
            OP_SET_TRANSFORM,
            h,
            fw(5.0),
            fw(0.0),
            fw(0.0),
            fw(0.0),
            fw(0.0),
            fw(0.0),
            fw(1.0),
            fw(1.0),
            fw(1.0),
            fw(1.0),
        ];
        assert_eq!(execute(&mv, &mut s, &mut ev).unwrap(), 1);
        assert!(ev.is_empty());
        assert_eq!(s.local_position(Handle(h)).unwrap().x, 5.0);
        assert_eq!(
            execute(&[OP_DESTROY, h, OP_DESTROY, h], &mut s, &mut ev).unwrap(),
            2
        );
        assert_eq!(ev, vec![EV_STALE, h, 0]);
        assert_eq!(
            execute(&[9], &mut s, &mut ev),
            Err(EngineError::MalformedCommand { offset: 0 })
        );
        assert_eq!(
            execute(&[OP_DESTROY], &mut s, &mut ev),
            Err(EngineError::MalformedCommand { offset: 0 })
        );
    }
}
