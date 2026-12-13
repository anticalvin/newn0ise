//! Scene data and world kernels: the heightfield terrain (generation, paint, queries, erosion), grass scatter, and the
//! entity transform store (structure-of-arrays, hierarchy, frustum culling, JSON serialization).
pub mod ambient;
pub mod displace;
pub mod erosion;
pub mod fracture;
pub mod launcher;
pub mod scatter;
pub mod scene;
pub mod sdfgrid;
pub mod sdfmesh;
pub mod terrain;
pub mod voxel;
