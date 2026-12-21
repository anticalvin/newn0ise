import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createProjects } from '../src/core/projects.js';
import { exportZip, importZip, newManifest, validatePackage } from '../src/core/projectstore.js';
import { zip, unzip } from '../src/core/util.js';

const terrain = { seed: 73, preset: 'blank', h: await zip(new Uint8Array(4)), paint: await zip(new Uint8Array(512 * 512 * 4)) };
const box = (id, position, size, color) => ({ id, prefab:'prim.box', transform:{position,scale:size}, parameters:{color} });
const scene = (name, entities) => ({ format:'n0ise.core.scene', version:4, name, preset:'blank', terrain, spawn:[0,6,0], level:true, entities });
const manifest = { ...newManifest('Closing Time - synthetic fixture'), startScene:{scene:'street'}, scenes:['shop','street'] };
const scenes = {
  shop:scene('Corner shop', [box('counter',[0,1,-3],[3,2,1],'#c46d50'),box('display',[3,1,-3],[2,2,1],'#76a4ad')]),
  street:scene('Street', [box('shop-facade',[0,2,-8],[10,4,1],'#daaa8b'),box('curb',[0,.12,-2],[18,.24,1],'#999999')])
};
validatePackage(manifest, scenes);
const bytes = await exportZip({manifest,scenes});
const archive = importZip(bytes);
assert.deepEqual({...archive.scenes},scenes);
assert.equal(archive.manifest.startScene.scene,'street');
assert.equal((await unzip(archive.scenes.shop.terrain.paint)).length,1048576);

// Actual HTML packer and shell, with an inert runtime stub; this tests the player payload, not WebGL or application boot.
const coreHtml = await readFile(new URL('../core.html', import.meta.url), 'utf8');
globalThis.fetch = async path => new Response(path==='core.html'?coreHtml:path==='assets/core.js'?'globalThis.stubbedRuntime = true;':'');
const P = createProjects({name:manifest.name, assets:{has:()=>false},importer:{bundle:()=>[]}});
const result = await P.exportPlayer({name:manifest.name,project:{startScene:manifest.startScene.scene,scenes},download:false,returnHtml:true});
const shim = result.html.match(/<script>(window\.__N0_PLAYER__=[\s\S]*?)<\/script>/)[1];
const window = {fetch:globalThis.fetch}; runInNewContext(shim,{window});
assert.equal(window.__N0_PLAYER__.project.startScene,'street');
assert.deepEqual(JSON.parse(JSON.stringify(window.__N0_PLAYER__.project.scenes)),scenes);
assert.equal(window.__N0_PLAYER__.scene,null);
const old = await P.exportPlayer({name:'single',scene:scenes.shop,download:false,returnHtml:true});
assert.match(old.html, /"scene":\{"format":"n0ise.core.scene"/);
assert.match(old.html, /"project":null/);
const attached = structuredClone(scenes);
attached.shop.entities.push({id:'lost-sign',prefab:'asset',parameters:{assetId:'missing-shop-sign'}});
await assert.rejects(P.exportPlayer({project:{startScene:'street',scenes:attached},download:false}),/missing-shop-sign/);
const broken = createProjects({name:manifest.name, assets:{has:()=>true,meta:()=>({url:'assets/lost.glb'})},importer:{bundle:()=>[]}});
const previousFetch=globalThis.fetch; globalThis.fetch=async path=>path==='assets/lost.glb'?new Response('',{status:404}):previousFetch(path);
await assert.rejects(broken.exportPlayer({project:{startScene:'street',scenes:attached},download:false}),/assets\/lost.glb/);
globalThis.fetch=previousFetch;
if (process.argv[2]) await writeFile(process.argv[2],bytes);
console.log('PASS: two editable scenes and nonfirst start preserved in .n0project and actual HTML payload; prior single-scene payload kept. Runtime stub; not browser/offline game verification.');
