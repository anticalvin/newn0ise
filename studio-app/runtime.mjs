import * as T from './vendor/three.mjs';
import * as engine from '../src/engine.js';
import {effects,effectValues,effectService} from './effects.mjs';

export {effects,effectValues};

const degree = Math.PI/180;
const targetOptions = {depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
const blit = engine.HEAD+`
uniform sampler2D uSrc;
uniform float uEncode;
vec3 encode(vec3 c) {
  return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(vec3(.0031308),c));
}
void main(){
  vec4 c=texture(uSrc,vUv);
  o=vec4(uEncode>.5?encode(c.rgb):c.rgb,c.a);
}`;

function canvas2d(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/* ---- meshes sent from 3D (asset.format 'studio-mesh') ---- */
const isMesh = asset => asset?.format === 'studio-mesh' && asset.version === 1 && !!asset.mesh;
function unpack(b64,Type) {
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Type(bytes.buffer);
}
/* a small key that does not stringify megabytes of geometry on every frame */
function assetKey(asset) {
  if (!isMesh(asset)) return JSON.stringify(asset);
  return JSON.stringify([asset.mesh.id,asset.mesh.vertexCount,asset.mesh.triangleCount,asset.material.color,asset.material.roughness,asset.material.metalness,
    asset.material.map ? asset.material.map.length+':'+asset.material.map.slice(-24) : '',asset.transform,asset.camera]);
}
function meshGeometry(asset) {
  const m = asset.mesh, g = new T.BufferGeometry();
  const pos = unpack(m.positions,Float32Array), nrm8 = unpack(m.normals,Int8Array), nrm = new Float32Array(nrm8.length);
  for (let i = 0; i < nrm8.length; i++) nrm[i] = nrm8[i]/127;
  /* centre the mesh and scale it to a fixed radius, so any model frames the same way as the torus */
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    if (pos[i] < x0) x0 = pos[i]; if (pos[i] > x1) x1 = pos[i];
    if (pos[i+1] < y0) y0 = pos[i+1]; if (pos[i+1] > y1) y1 = pos[i+1];
    if (pos[i+2] < z0) z0 = pos[i+2]; if (pos[i+2] > z1) z1 = pos[i+2];
  }
  const cx = (x0+x1)/2, cy = (y0+y1)/2, cz = (z0+z1)/2;
  let r = 0;
  for (let i = 0; i < pos.length; i += 3) r = Math.max(r,Math.hypot(pos[i]-cx,pos[i+1]-cy,pos[i+2]-cz));
  const k = r > 1e-9 ? .95/r : 1;
  for (let i = 0; i < pos.length; i += 3) { pos[i] = (pos[i]-cx)*k; pos[i+1] = (pos[i+1]-cy)*k; pos[i+2] = (pos[i+2]-cz)*k; }
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('normal',new T.BufferAttribute(nrm,3));
  if (m.uvs) g.setAttribute('uv',new T.BufferAttribute(unpack(m.uvs,Float32Array),2));
  const idx = m.indexType === 'u32' ? unpack(m.indices,Uint32Array) : unpack(m.indices,Uint16Array);
  for (let i = 0; i < idx.length; i++) if (idx[i] >= m.vertexCount) throw Error('This mesh refers to a point that does not exist.');
  g.setIndex(new T.BufferAttribute(idx,1));
  g.computeBoundingSphere();
  return g;
}

export function createRuntime(canvas,onChange,onError,onUpdate = () => {}) {
  let hardware, spatialLayer, dragStart, disposed = false;
  const meshes = new Map(), maps = new Map();
  let visible = new Set();
  const cache = new Map(), errors = new Map();
  const graph = StudioGraph;

  function init(verify = true) {
    if (hardware) {
      if (verify && !hardware.verified) { hardware.service.verify(); hardware.verified=true; }
      return hardware;
    }
    if (disposed) throw Error('The Studio renderer has been released.');
    const renderer = new T.WebGLRenderer({
      canvas,alpha:true,premultipliedAlpha:false,antialias:true,preserveDrawingBuffer:true
    });
    renderer.setClearColor(0,0);
    const gl = renderer.getContext();
    engine.attachGL(canvas,null,gl);
    const scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xffffff,0x44444a,.35));
    const key = new T.DirectionalLight(0xffffff,1.5);
    key.position.set(3,5,4);
    const rim = new T.DirectionalLight(0xaab8ff,.5);
    rim.position.set(-4,2,-3);
    scene.add(key,rim);
    const room = new T.RoomEnvironment(), pmrem = new T.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room,.04);
    room.dispose();
    pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.45;
    const camera = new T.PerspectiveCamera(42,1,.05,200);
    camera.position.set(0,0,3.55);
    camera.lookAt(0,0,0);
    const material = new T.MeshStandardMaterial();
    const mesh = new T.Mesh(new T.TorusGeometry(.7,.28,32,64),material);
    scene.add(mesh);

    const controls = new T.TransformControls(camera);
    controls.setMode('rotate');
    controls.setSize(.8);
    const helper = controls.getHelper();
    scene.add(helper);
    helper.visible = false;
    controls.addEventListener('mouseDown',() => {
      dragStart = spatialLayer?.asset.transform.rotation.slice();
    });
    controls.addEventListener('objectChange',() => {
      if (!spatialLayer) return;
      spatialLayer.asset.transform.rotation = mesh.rotation.toArray().slice(0,3);
      spatialFrame();
    });
    controls.addEventListener('mouseUp',() => {
      if (spatialLayer && dragStart) onChange(dragStart);
      dragStart = null;
    });

    const vao = gl.createVertexArray(), upload = gl.createTexture();
    const program = engine.mkProg(engine.VS,blit);
    for (const shader of gl.getAttachedShaders(program.p)) {
      gl.detachShader(program.p,shader);
      gl.deleteShader(shader);
    }
    hardware = {
      renderer,gl,scene,camera,mesh,material,environment,controls,helper,vao,upload,program,
      service:effectService(gl),target:null,targets:[],size:'',meshKey:'',sceneKey:'',sceneTexture:null
    };
    hardware.verified=verify;
    if (verify) hardware.service.verify();
    return hardware;
  }

  function supportedAsset(asset) {
    return isMesh(asset) || asset?.format === 'studio-scene' && asset.version === 1 &&
      asset.geometry?.kind === 'torus' && asset.material?.kind === 'metal';
  }

  function cachedGeometry(asset) {
    const id = asset.mesh.id;
    let g = meshes.get(id);
    if (g) { meshes.delete(id); meshes.set(id,g); return g; }
    g = meshGeometry(asset);
    meshes.set(id,g);
    while (meshes.size > 3) { const old = meshes.keys().next().value; meshes.get(old).dispose(); meshes.delete(old); }
    return g;
  }

  /* the base colour map decodes asynchronously; when it is ready the layer is drawn again */
  function cachedMap(h,src,flipY) {
    const key = src.length+':'+src.slice(-32)+':'+flipY;
    let e = maps.get(key);
    if (e) return e.ready ? e.tex : null;
    const tex = new T.Texture();
    tex.flipY = flipY; tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping;
    e = {tex,ready:false}; maps.set(key,e);
    const img = new Image();
    img.onload = () => { if (disposed) return; tex.image = img; tex.needsUpdate = true; e.ready = true; cache.clear(); if (hardware) hardware.sceneKey = ''; onUpdate(); };
    img.onerror = () => { maps.delete(key); };
    img.src = src;
    while (maps.size > 3) { const old = maps.keys().next().value; maps.get(old).tex.dispose(); maps.delete(old); }
    return null;
  }

  function setMeshAsset(h,asset) {
    const m = asset.material, c = asset.camera;
    if (h.meshKey !== 'mesh:'+asset.mesh.id) {
      if (h.ownGeometry !== false) h.mesh.geometry.dispose();
      h.mesh.geometry = cachedGeometry(asset);
      h.ownGeometry = false;
      h.meshKey = 'mesh:'+asset.mesh.id;
    }
    h.material.color.set(m.color);
    h.material.roughness = m.roughness;
    h.material.metalness = m.metalness;
    h.material.side = T.DoubleSide;
    const map = m.map ? cachedMap(h,m.map,m.mapFlipY !== false) : null;
    if (h.material.map !== map) { h.material.map = map; h.material.needsUpdate = true; }
    h.mesh.rotation.set(...asset.transform.rotation,'XYZ');
    h.mesh.updateMatrixWorld(true);
    /* the layer's own camera: orbit and zoom around the model. The 3D scene it came from is not involved. */
    const az = c.azimuth*degree, el = c.elevation*degree, d = 3.55/c.zoom;
    h.camera.position.set(Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d,Math.cos(az)*Math.cos(el)*d);
    h.camera.lookAt(0,0,0);
    centreMesh(h);
  }

  function setMesh(h,asset) {
    if (!supportedAsset(asset)) throw Error('Scene asset requires an unavailable adapter.');
    if (isMesh(asset)) return setMeshAsset(h,asset);
    if (h.material.map) { h.material.map = null; h.material.needsUpdate = true; }
    h.material.side = T.FrontSide;
    h.camera.position.set(0,0,3.55); h.camera.lookAt(0,0,0);
    const g = asset.geometry, m = asset.material;
    const limits = (n,d,min,max) => Number.isFinite(n) ? Math.min(max,Math.max(min,n)) : d;
    const args = [limits(g.radius,.7,.05,2),limits(g.tube,.28,.02,1),
      Math.round(limits(g.radialSegments,32,8,128)),Math.round(limits(g.tubularSegments,64,8,128))];
    const key = args.join(',');
    if (key !== h.meshKey) {
      if (h.ownGeometry !== false) h.mesh.geometry.dispose();
      h.mesh.geometry = new T.TorusGeometry(...args);
      h.ownGeometry = true;
      h.meshKey = key;
    }
    h.material.color.set(/^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#d8d6cf');
    h.material.roughness = limits(m.roughness,.21,.03,1);
    h.material.metalness = limits(m.metalness,1,0,1);
    h.mesh.rotation.set(...asset.transform.rotation,'XYZ');
    h.mesh.updateMatrixWorld(true);
    centreMesh(h);
  }

  /* Perspective pulls a tilted model toward whichever side is nearer, so a camera aimed at its middle draws it off-centre.
     Project the model's points, find the middle of what is actually drawn, and shift the view so that sits in the middle of the layer. */
  function centreMesh(h) {
    const cam = h.camera, pos = h.mesh.geometry.attributes.position;
    cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const M = h.mesh.matrixWorld.elements, V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const wx = M[0]*px+M[4]*py+M[8]*pz+M[12], wy = M[1]*px+M[5]*py+M[9]*pz+M[13], wz = M[2]*px+M[6]*py+M[10]*pz+M[14];
      const ex = V[0]*wx+V[4]*wy+V[8]*wz+V[12], ey = V[1]*wx+V[5]*wy+V[9]*wz+V[13], ez = V[2]*wx+V[6]*wy+V[10]*wz+V[14];
      const cw = P[3]*ex+P[7]*ey+P[11]*ez+P[15] || 1;
      const nx = (P[0]*ex+P[4]*ey+P[8]*ez+P[12])/cw, ny = (P[1]*ex+P[5]*ey+P[9]*ez+P[13])/cw;
      if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
    }
    const cx = (x0+x1)/2, cy = (y0+y1)/2, w = h.renderer.domElement.width || 1, ht = h.renderer.domElement.height || 1;
    if (Math.abs(cx) > .002 || Math.abs(cy) > .002) { cam.setViewOffset(w,ht,cx*w/2,-cy*ht/2,w,ht); cam.updateProjectionMatrix(); }
  }

  function resize(h,w,height) {
    const size = w+'x'+height;
    if (size === h.size) return;
    h.target?.dispose();
    for (const target of h.targets) engine.freeRT(target);
    h.targets = [];
    h.target = null;
    h.sceneKey = '';
    h.sceneTexture = null;
    h.renderer.setSize(w,height,false);
    h.camera.aspect = w/height;
    h.camera.zoom = Math.min(1,w/height);
    h.camera.updateProjectionMatrix();
    h.size = size;
    h.meshKey = h.meshKey;
  }

  function sceneTexture(h,asset,w,height) {
    const key = assetKey(asset);
    if (key === h.sceneKey) return h.sceneTexture;
    h.target ??= new T.WebGLRenderTarget(w,height,targetOptions);
    setMesh(h,asset);
    h.helper.visible = false;
    h.renderer.setRenderTarget(h.target);
    h.renderer.render(h.scene,h.camera);
    const {gl} = h;
    h.sceneTexture = gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME);
    h.renderer.setRenderTarget(null);
    h.sceneKey = key;
    return h.sceneTexture;
  }

  function beginRaw(h) {
    const {gl} = h;
    h.renderer.resetState();
    gl.bindVertexArray(h.vao);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.colorMask(true,true,true,true);
  }

  function copyTexture(h,source,target,encode = false) {
    engine.bindRT(target);
    h.program.use();
    h.program.f('uEncode',encode ? 1 : 0);
    engine.samp(h.program,'uSrc',0,source);
    engine.draw();
    return target?.tex;
  }

  function upload(h,source) {
    const {gl} = h;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,h.upload);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    try {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source);
    } finally { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); }
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return h.upload;
  }

  function renderLayer(layer,doc,w,height,raster,resourceKey = raster,previewTo = null) {
    if (!previewTo) visible.add(layer.id);
    const context = {
      width:w,height,time:doc.time,fps:doc.fps,frame:Math.round(doc.time*doc.fps),
      seed:doc.seed,quality:'full',signal:lifetime.signal
    };
    let plan, warning = '';
    try {
      plan = graph.plan(layer.chain,previewTo || 'output');
      if (plan.some(({node}) => node.type === 'effect' && !effects.has(node.params.effect))) {
        throw Error('A saved effect is unavailable. Its settings are preserved.');
      }
    } catch (e) {
      if (previewTo) return null; // never mistake the fallback picture for a node result
      warning = e.message;
      plan = graph.plan(graph.create(layer.type));
    }
    const signature = JSON.stringify([
      context.width,context.height,context.time,context.fps,context.seed,assetKey(layer.asset),warning,
      plan.map(({node,inputs}) => [node.id,node.type,node.params,inputs])
    ]);
    const previous = !previewTo && cache.get(layer.id);
    if (previous?.signature === signature && previous.source === resourceKey) {
      cache.delete(layer.id);
      cache.set(layer.id,previous);
      return previous.canvas;
    }

    let result = null;
    try {
      if (context.signal.aborted) return null;
      const h = init(!previewTo);
      resize(h,w,height);
      const source = layer.type === 'scene' ? sceneTexture(h,layer.asset,w,height) : null;
      beginRaw(h);
      try {
        const targets = h.targets;
        if (!targets.length) targets.push(engine.mkRT(w,height),engine.mkRT(w,height));
        const outputs = new Map();
        let i = 0;
        for (const {node,inputs} of plan) {
          if (node.type === 'scene') outputs.set(node.id,copyTexture(h,source,targets[i++%2],true));
          else if (node.type === 'layer') outputs.set(node.id,raster());
          else if (node.type === 'upload') outputs.set(node.id,upload(h,outputs.get(inputs.input)));
          else if (node.type === 'effect') {
            const input = outputs.get(inputs.input);
            outputs.set(node.id,node.params.disabled ? input :
              h.service.apply(node.params.effect,node.params.values,input,targets[i++%2],context));
          } else if (node.type === 'output') copyTexture(h,outputs.get(inputs.input),null);
        }
        if (previewTo && previewTo !== 'output') {
          const texture = outputs.get(previewTo);
          if (!texture) return null;
          copyTexture(h,texture,null);
        }
        result = previous?.canvas ?? canvas2d(w,height);
        if (result.width !== w) result.width = w;
        if (result.height !== height) result.height = height;
        const ctx = result.getContext('2d');
        ctx.clearRect(0,0,w,height);
        ctx.drawImage(canvas,0,0);
      } finally { h.renderer.resetState(); }
    } catch (e) {
      warning = e.message;
    }
    if (previewTo) return warning ? null : result;
    errors.set(layer.id,warning);
    if (result) {
      cache.set(layer.id,{signature,canvas:result,source:resourceKey});
      while (cache.size > 4) cache.delete(cache.keys().next().value);
    }
    return result;
  }

  function spatialFrame() {
    if (!spatialLayer || !hardware) return;
    const h = hardware;
    h.renderer.setRenderTarget(null);
    h.renderer.render(h.scene,h.camera);
  }

  function enter(layer,w,height) {
    try {
      const h = init();
      resize(h,w,height);
      const wasInSpatial = !!spatialLayer;
      spatialLayer = layer;
      if (!wasInSpatial) {
        h.controls.connect(canvas);
        h.controls.attach(h.mesh);
      }
      setMesh(h,layer.asset);
      h.helper.visible = true;
      spatialFrame();
      return true;
    } catch (e) {
      exit();
      onError(e.message);
      return false;
    }
  }

  function exit() {
    if (!spatialLayer) return;
    spatialLayer = null;
    dragStart = null;
    hardware.controls.detach();
    hardware.controls.disconnect();
    hardware.helper.visible = false;
  }

  function setRotation(layer,axis,value) {
    if (!supportedAsset(layer.asset)) return;
    layer.asset.transform.rotation[axis] = value*degree;
    if (spatialLayer && hardware) {
      spatialLayer = layer;
      setMesh(hardware,layer.asset);
      spatialFrame();
    }
  }

  function setCamera(layer,key,value) {
    if (!isMesh(layer.asset) || !Number.isFinite(value)) return;
    const c = layer.asset.camera ??= {azimuth:22,elevation:12,zoom:1};
    const lim = {azimuth:[-3600,3600],elevation:[-89,89],zoom:[.3,3]}[key];
    if (!lim) return;
    c[key] = Math.min(lim[1],Math.max(lim[0],value));
    if (spatialLayer && hardware) { spatialLayer = layer; setMesh(hardware,layer.asset); spatialFrame(); }
  }
  function resetCamera(layer) {
    if (!isMesh(layer.asset)) return;
    layer.asset.camera = {azimuth:22,elevation:12,zoom:1};
    if (spatialLayer && hardware) { spatialLayer = layer; setMesh(hardware,layer.asset); spatialFrame(); }
  }

  const lifetime = new AbortController();
  function dispose() {
    if (disposed) return;
    disposed = true;
    lifetime.abort();
    cache.clear();
    errors.clear();
    exit();
    const h = hardware;
    if (!h) return;
    h.controls.dispose();
    h.target?.dispose();
    h.environment.dispose();
    if (h.ownGeometry !== false) h.mesh.geometry.dispose();
    for (const g of meshes.values()) g.dispose();
    for (const e of maps.values()) e.tex.dispose();
    meshes.clear(); maps.clear();
    h.material.dispose();
    for (const target of h.targets) engine.freeRT(target);
    h.service.dispose();
    h.gl.deleteProgram(h.program.p);
    h.gl.deleteVertexArray(h.vao);
    h.gl.deleteTexture(h.upload);
    h.renderer.dispose();
    h.renderer.forceContextLoss();
    hardware = null;
  }

  return {
    enter,exit,setRotation,setCamera,resetCamera,supportedAsset,isMesh,renderLayer,dispose,
    previewLayer(layer,doc,w,h,raster,nodeId) { return renderLayer(layer,doc,w,h,raster,raster,nodeId); },
    prepare() { try { init(); } catch {} },
    begin() { visible = new Set(); },
    end() {
      for (const id of cache.keys()) if (!visible.has(id)) cache.delete(id);
      for (const id of errors.keys()) if (!visible.has(id)) errors.delete(id);
      return [...errors.values()].filter(Boolean);
    }
  };
}
