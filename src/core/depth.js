// Reversed depth: near is 1 and far is 0, so a floating point depth buffer keeps its precision out to the horizon. Core draws from 0.06 m to 140 km in one pass; with ordinary depth,
// surfaces a few kilometres away shared the same value and flickered. Falls back to ordinary depth where the browser has no EXT_clip_control.
import * as THREE from 'three';
/* put in front of a fragment shader that reads tDepth: far(z) is sky or nothing drawn, metres(z) is distance along the view */
export const DEPTH_GLSL = `
#ifdef USE_REVERSED_DEPTH_BUFFER
  bool n0sky(float z){ return z < 1e-7; }
  float n0metres(float z, float near, float far){ return near * far / (max(z, 1e-9) * (far - near) + near); }
#else
  bool n0sky(float z){ return z > .999999; }
  float n0metres(float z, float near, float far){ return near * far / (far - z * (far - near)); }
#endif
`;
/* after v.project(camera): is the point in front of the camera? */
export const inFront = (v, camera) => camera.reversedDepth ? v.z > 0 : v.z < 1;
const std = new THREE.PerspectiveCamera();
/* the ordinary projection, for renderers outside three.js */
export function plainProjection(camera) { if (!camera.reversedDepth || !camera.isPerspectiveCamera) return camera.projectionMatrix; for (const k of ['fov', 'aspect', 'near', 'far', 'zoom', 'filmGauge', 'filmOffset']) std[k] = camera[k]; std.view = camera.view; std.updateProjectionMatrix(); return std.projectionMatrix; }
