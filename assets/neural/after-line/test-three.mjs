// Parse all native GLBs with the same Three.js package used by the current n0ise workspace.
// Usage: THREE_PACKAGE=/path/to/node_modules/three node test-three.mjs
import { readFile,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const pkg=resolve(process.env.THREE_PACKAGE || './node_modules/three')
const T=await import(pathToFileURL(pkg+'/build/three.module.js'))
const {GLTFLoader}=await import(pathToFileURL(pkg+'/examples/jsm/loaders/GLTFLoader.js'))
const manifest=JSON.parse(await readFile(new URL('./manifest.json',import.meta.url),'utf8')), rows=[]
const loader=new GLTFLoader()
for(const a of manifest.assets){
 const file=new URL('./glb/'+a.id+'.glb',import.meta.url),b=await readFile(file)
 const gltf=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const scene=gltf.scene;scene.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(scene,true), size=box.getSize(new T.Vector3()), c=box.getCenter(new T.Vector3())
 let meshes=0,triangles=0,materials=new Set()
 scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;materials.add(o.material);assert.ok(o.geometry.attributes.normal);assert.ok(o.material.isMeshStandardMaterial)}})
 const expected=a.dimensions_m
 assert.ok(Math.abs(box.min.y)<.0002, a.id+' ground')
 assert.ok(Math.abs(c.x)<.0002 && Math.abs(c.z)<.0002,a.id+' pivot')
 assert.ok(Math.abs(size.x-expected.width)<.0004 && Math.abs(size.y-expected.height)<.0004 && Math.abs(size.z-expected.depth)<.0004,a.id+' dimensions')
 assert.equal(triangles,a.triangles,a.id+' triangle count')
 rows.push({id:a.id,meshes,triangles,materials:materials.size,pivot_y:box.min.y,size_xyz:size.toArray()})
}
const result={three_revision:T.REVISION,asset_count:rows.length,total_triangles:rows.reduce((n,r)=>n+r.triangles,0),all_imports_passed:true,assets:rows}
await writeFile(new URL('./three-import-validation.json',import.meta.url),JSON.stringify(result,null,2))
console.log(JSON.stringify({...result,assets:undefined}))
