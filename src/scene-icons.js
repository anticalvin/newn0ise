// Fixed silhouettes keep the shape picker cheap even on devices with one WebGL context.
const shapes={
  Cube:'<path fill="#f0e6d7" d="m4 10 16-8 16 8-16 9Z"/><path fill="#bbae9e" d="m4 10 16 9v19L4 29Z"/><path fill="#786e64" d="M36 10 20 19v19l16-9Z"/>',
  Sphere:'<circle cx="20" cy="20" r="17"/>',
  Cylinder:'<path d="M5 9v22a15 6 0 0 0 30 0V9Z"/><ellipse cx="20" cy="9" rx="15" ry="6" fill="#eee5d7"/>',
  Cone:'<path d="M20 2 3 31a17 6 0 0 0 34 0Z"/>',
  Pyramid:'<path d="m20 2-18 27 21 9Z"/><path fill="#84796b" d="m20 2 3 36 15-11Z"/>',
  Capsule:'<rect x="10" y="1" width="20" height="38" rx="10" transform="rotate(30 20 20)"/>',
  Plane:'<path d="M1 24 15 8l24 7-14 17Z"/>',
  Wall:'<path d="M3 4 33 12v25L3 29Z"/><path fill="#776d63" d="M33 12l5-4v25l-5 4Z"/><path fill="#eee5d7" d="m3 4 5-3 30 7-5 4Z"/>',
  Ramp:'<path d="m3 22 17 9 17-18-16-8Z"/><path fill="#786e64" d="m20 31 17-18v13Z"/>',
  Stairs:'<path d="M2 34v-8h9v-8h9v-8h9V2h9v32Z"/>',
  Clay:'<path d="M4 16Q5 2 22 4T37 23Q38 36 17 37T4 16"/>',
  Knot:'<path d="M20 29C-9 10 36 3 34 19S5 41 11 15 47 25 20 29Z" fill="none" stroke-width="6"/>'
};
export function shapeIcon(name){
  const id='form-'+name;
  const ring='<ellipse cx="20" cy="20" rx="15" ry="11" fill="none" stroke-width="'+(name==='Ring'?3:9)+'" transform="rotate(-35 20 20)"/>';
  return '<svg aria-hidden="true" viewBox="0 0 40 40"><defs><radialGradient id="'+id+'" cx="28%" cy="20%" r="82%"><stop stop-color="#fff6e7"/><stop offset=".57" stop-color="#c8bcaa"/><stop offset="1" stop-color="#71685e"/></radialGradient></defs><g fill="url(#'+id+')" stroke="url(#'+id+')" stroke-width="0">'+(shapes[name]||ring)+'</g></svg>';
}
