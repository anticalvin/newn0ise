/* Brush measurement independent of DOM/camera event plumbing. Use the camera's
   actual projection and the object's complete linear transform, including
   non-uniform scale, instead of treating its X scale as all three axes. */
export const MIN_BRUSH_PX=2,MAX_BRUSH_PX=240;
export const clampBrushPx=v=>Math.max(MIN_BRUSH_PX,Math.min(MAX_BRUSH_PX,Math.round(v)));
export function brushWorldRadius(THREE,camera,point,height,pixels){
  if(!point||!Number.isFinite(height)||height<=0||!Number.isFinite(pixels)||pixels<=0)return 0;
  camera.updateMatrixWorld();
  const depth=-point.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const py=Math.abs(camera.projectionMatrix.elements[5]);
  return depth>0&&py>1e-12?pixels*2*depth/(height*py):0;
}
export function sculptMetric(THREE,matrixWorld){
  // Singular transforms have no well-defined world-to-local displacement.
  const m=matrixWorld.elements,linear=new THREE.Matrix3().setFromMatrix4(matrixWorld);
  if(!Number.isFinite(linear.determinant())||Math.abs(linear.determinant())<1e-30)return null;
  const inverse=linear.clone().invert(),normal=inverse.clone().transpose();
  return {
    distance2(x,y,z){const a=m[0]*x+m[4]*y+m[8]*z,b=m[1]*x+m[5]*y+m[9]*z,c=m[2]*x+m[6]*y+m[10]*z;return a*a+b*b+c*c;},
    worldVector(v){return v.applyMatrix3(linear);},
    localVector(v){return v.applyMatrix3(inverse);},
    worldNormal(v){return v.applyMatrix3(normal).normalize();}
  };
}
export function brushWeight(distance2,radius2,normalDot=1,frontOnly=true){
  if(!Number.isFinite(distance2)||radius2<=0||distance2>=radius2||(frontOnly&&normalDot<=.08))return 0;
  const t=1-distance2/radius2;return t*t*(3-2*t);
}
/* Weld coincident UV seam vertices, but don't collapse nearby separate layers
   of tiny props. Scale the tolerance with the actual local geometry. */
export function sculptWeldStep(span){
  return Math.max(1e-9,Math.min(1e-4,span*1e-6||1e-9));
}
