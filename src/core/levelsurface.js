import * as THREE from 'three';
import { applySurfaceDetail } from './surface-detail.js';

// One reflected ray per wet pixel against a bounded set of static level shapes.
// The editor grid remains a separate material, with no shader cost.
function pavement(app, wet) {
  const limit = 40;
  const mat = new THREE.MeshStandardMaterial({color:0x535964,roughness:wet ? .36 : .91});
  const centers = Array.from({length:limit}, () => new THREE.Vector3());
  const radii = centers.map(() => new THREE.Vector3()), tints = centers.map(() => new THREE.Color());
  const count = {value:0};
  let rev = -1;
  mat.onBeforeRender = () => {
    if (!wet || rev === app.entities.rev) return;
    rev = app.entities.rev;
    count.value = 0;
    const distance = r => Math.hypot(r.transform.position[0], r.transform.position[2]);
    const boxes = [...app.entities.recs.values()].filter(r => !r.parent && ['build.block','build.pillar'].includes(r.prefab) && !r.transform.rotation.some(v => Math.abs(v) > .001));
    for (const rec of boxes.sort((a,b) => distance(a)-distance(b)).slice(0,limit)) {
      const i = count.value++;
      radii[i].fromArray(rec.parameters.size).multiply(new THREE.Vector3().fromArray(rec.transform.scale)).multiplyScalar(.5);
      centers[i].fromArray(rec.transform.position); centers[i].y += radii[i].y;
      tints[i].set(rec.parameters.color);
    }
  };
  mat.customProgramCacheKey = () => 'level-pavement-' + wet;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,{nBoxes:count,centers:{value:centers},radii:{value:radii},tints:{value:tints}});
    shader.vertexShader = 'varying vec3 roadPos;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      roadPos = (modelMatrix * vec4(transformed,1.)).xyz;`);
    shader.fragmentShader = `
      varying vec3 roadPos;
      uniform int nBoxes;
      uniform vec3 centers[${limit}], radii[${limit}], tints[${limit}];
      float grain(vec2 p){return fract(sin(dot(p,vec2(41.51,79.18)))*43758.5453);}
      float patchNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grit = patchNoise(roadPos.xz*42.);
      float patchiness = patchNoise(roadPos.xz*.45)+.32*patchNoise(roadPos.xz*3.);
      outgoingLight *= .64+.42*grit+.22*patchiness;
      ${wet ? `
        vec3 rd = reflect(normalize(roadPos-cameraPosition),vec3(0,1,0));
        rd.xz += vec2(grit-.5,patchiness-.6)*.022;
        vec3 inv = 1./(rd+vec3(.000001));
        vec3 sheen = vec3(.24,.32,.46);
        float nearest = 100.;
        for(int i=0;i<${limit};i++){
          if(i>=nBoxes)break;
          vec3 t=(centers[i]-roadPos)*inv, span=radii[i]*abs(inv);
          vec3 lo=t-span, hi=t+span;
          float entry=max(lo.x,max(lo.y,lo.z));
          if(entry>.01 && entry<nearest && entry<min(hi.x,min(hi.y,hi.z))){
            nearest=entry;sheen=tints[i]*.48;
          }
        }
        float fresnel=.08+.52*pow(1.-clamp(rd.y,0.,1.),3.);
        outgoingLight=mix(outgoingLight,sheen*clamp(length(outgoingLight)*4.,.09,1.),smoothstep(.27,.78,patchiness)*fresnel);
      ` : ''}
      #include <opaque_fragment>`);
  };
  return applySurfaceDetail(mat, 'asphalt');
}

// Plain ground of one kind: a colour, two scales of patchiness and a fine grain, all from the world position. It fades into the sky at the horizon like the grid does.
export const GROUNDS = { grass: ['#5d7a43', '#7d8f4c', .5], dirt: ['#7a6248', '#5f4c39', .55], sand: ['#cdb588', '#bba274', .3], snow: ['#e9eef2', '#d3dde6', .18], concrete: ['#96968f', '#8c8c88', .22] };
function soil(app, kind, hazed) {
  const [a, b, grit] = GROUNDS[kind], mat = hazed(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), app, 'level-ground-' + kind), base = mat.onBeforeCompile, ca = { value: new THREE.Color(a) }, cb = { value: new THREE.Color(b) };
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r); sh.uniforms.gA = ca; sh.uniforms.gB = cb;
    sh.vertexShader = 'varying vec2 gXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n gXZ = (modelMatrix * vec4(position, 1.)).xz;');
    sh.fragmentShader = `varying vec2 gXZ; uniform vec3 gA, gB;
      float gH(vec2 p){ p = mod(p, 512.); return fract(sin(dot(p, vec2(41.51, 79.18))) * 43758.5453); }
      float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gH(i), gH(i+vec2(1,0)), f.x), mix(gH(i+vec2(0,1)), gH(i+1.), f.x), f.y); }
    ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float far = clamp(1. - length(fwidth(gXZ)) * 5., 0., 1.), broad = gN(gXZ * .07) * .6 + gN(gXZ * .31) * .4, fine = mix(.5, gN(gXZ * 9.) * .5 + gN(gXZ * 31.) * .5, far);
        diffuseColor.rgb *= mix(gA, gB, smoothstep(.3, .7, broad)) * (1. + (fine - .5) * ${(grit * 1.4).toFixed(2)}); }`);
  };
  return mat;
}

export const SURFACES = ['grid', 'asphalt', 'wet', 'reactive-sand', ...Object.keys(GROUNDS)];
export function levelSurface(app, floor, hazed) {
  const grid=floor.material,gridGeom=floor.geometry,T=app.terrain;
  const pos=[],uv=[],ix=[];for(const [x0,z0,x1,z1] of [[-500,-500,-128,500],[128,-500,500,500],[-128,-500,128,-128],[-128,128,128,500]]){const k=pos.length/3;pos.push(x0,0,z0,x0,0,z1,x1,0,z0,x1,0,z1);uv.push(0,0,0,1,1,0,1,1);ix.push(k,k+1,k+2,k+2,k+1,k+3);}
  const apron=new THREE.BufferGeometry();apron.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));apron.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));apron.setIndex(ix);apron.computeVertexNormals();
  const reactive=()=>app.levelSurface==='reactive-sand';
  app.setLevelSurface = kind => {
    if (floor.material !== grid) floor.material.dispose();
    app.levelSurface = SURFACES.includes(kind) && (kind !== 'reactive-sand' || T?.mesh) ? kind : 'grid';
    floor.geometry=reactive()?apron:gridGeom;floor.position.y=reactive()?-.004:.004;if(T?.mesh)T.mesh.visible=reactive();if(app.sand?.mesh)app.sand.mesh.visible=reactive();
    floor.material = app.levelSurface === 'grid' ? grid : reactive()?soil(app,'sand',hazed):GROUNDS[app.levelSurface] ? soil(app, app.levelSurface, hazed) : pavement(app, app.levelSurface === 'wet');
    if(app.sandw){app.sandw.stale=true;app.sandw.ready=false;app.sandw.extAt=performance.now();}
  };
  app.levelSurface = 'grid';
  return () => {
    if (floor.material !== grid) grid.dispose();floor.geometry=gridGeom;apron.dispose();
    delete app.setLevelSurface; delete app.levelSurface;
  };
}
