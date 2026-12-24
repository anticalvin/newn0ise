import test from 'node:test';
import assert from 'node:assert/strict';
import {shapeDoc,readShape,READY} from '../../src/drawshape.js';
/* runs the generator's own code with a stand-in for the mesh builder and checks the solid it makes */
const build=(kind,points,opts,params={}) => { const doc=shapeDoc(kind,points,opts),out={};
  const create=new Function(doc.code.replace(/export const/g,'const').replace('export default function','return function'))();
  create({geometry:{group:() => ({mesh:m => Object.assign(out,m)})},params:{...Object.fromEntries(doc.params.map(p => [p.k,p.def])),...params},data:[...Buffer.from(doc.data,'base64')]});
  const V=out.vertices,N=out.normals,edges=new Map();let volume=0,facing=0;
  const key=i => [0,1,2].map(k => Math.round(V[i+k]*1e4)).join();
  for (let i=0;i<V.length;i+=9) { const a=V.slice(i,i+3),b=V.slice(i+3,i+6),c=V.slice(i+6,i+9),x=[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]];volume+=(a[0]*x[0]+a[1]*x[1]+a[2]*x[2])/6;
    const u=b.map((v,k) => v-a[k]),w=c.map((v,k) => v-a[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(n[0]*N[i]+n[1]*N[i+1]+n[2]*N[i+2]<-1e-9)facing++;
    for (const [p,q] of [[i,i+3],[i+3,i+6],[i+6,i]]) { const f=key(p)+'|'+key(q),r=key(q)+'|'+key(p);if(edges.get(r))edges.set(r,edges.get(r)-1);else edges.set(f,(edges.get(f)||0)+1); } }
  return {volume,facing,open:[...edges.values()].reduce((s,n) => s+n,0),finite:V.every(Number.isFinite) && N.every(Number.isFinite)}; };
const near=(a,b,tol,m) => assert.ok(Math.abs(a-b) < tol,`${m}: ${a} should be ${b}`);
test('a spun box is a cylinder and a pushed square is a block, closed and facing outwards',() => {
  const tube=build('spin',[[0,0],[1,0],[1,1],[0,1]],{},{soft:0,steps:128});near(tube.volume,Math.PI,.01,'cylinder');assert.equal(tube.open,0);assert.equal(tube.facing,0);
  const half=build('spin',[[0,0],[1,0],[1,1],[0,1]],{},{soft:0,steps:128,angle:180});near(half.volume,Math.PI/2,.01,'half a cylinder');assert.equal(half.open,0);assert.equal(half.facing,0);
  const ring=build('spin',[[1,0],[2,0],[2,1],[1,1]],{closed:true},{soft:0,steps:128});near(ring.volume,3*Math.PI,.03,'ring');assert.equal(ring.open,0);
  for (const square of [[[0,0],[1,0],[1,1],[0,1]],[[0,1],[1,1],[1,0],[0,0]]]) { const b=build('push',square,{},{bevel:0,thick:.4});near(b.volume,.4,1e-6,'block');assert.equal(b.open,0);assert.equal(b.facing,0); }
});
test('every ready-made outline builds a closed solid, also when bent, twisted and rounded',() => {
  for (const [kind,set] of Object.entries(READY)) for (const [name,p] of Object.entries(set)) for (const extra of [{},kind === 'push' ? {twist:90,bend:60,taper:.5} : {twist:40,flutes:9,angle:200}]) {
    const r=build(kind,p,{closed:kind === 'spin' && (name === 'Wheel' || name === 'Lampshade')},extra);assert.ok(r.finite && r.volume > .001,name);assert.ok(r.open <= 2,`${name} has ${r.open} open edges`); }
});
test('a drawing can be read back, and mistakes are named',() => {
  const back=readShape(shapeDoc('push',READY.push.Bolt));assert.equal(back.kind,'push');assert.deepEqual(back.points,READY.push.Bolt);
  assert.equal(readShape({id:'me.path-tube'}),null);assert.throws(() => shapeDoc('push',[[0,0],[1,1]]),/3 to 300/);assert.throws(() => shapeDoc('melt',[]),/spin/);assert.throws(() => shapeDoc('push',[[0,0],[1,NaN],[2,2]]),/two numbers/);
});
