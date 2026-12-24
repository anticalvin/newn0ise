// node tools/polyedit-test.mjs : Edit mode geometry stays closed (every edge has a twin) and has the right volume
import assert from 'node:assert/strict';
import {fromBuffers,faceGroups,extrude,inset,bevel,push,remove,toBuffers} from '../src/polyedit.js';
const P=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const Q=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7]];   // -z, +z, -y, +y, +x, -x (outward, CCW)
const pos=[],idx=[];P.forEach(p=>pos.push(...p));Q.forEach(q=>idx.push(q[0],q[1],q[2],q[0],q[2],q[3]));
const box=fromBuffers(Float32Array.from(pos),Uint32Array.from(idx));
const vol=m=>{let s=0;for(const [a,b,c] of m.T){const A=m.P[a],B=m.P[b],C=m.P[c];s+=(A[0]*(B[1]*C[2]-B[2]*C[1])-A[1]*(B[0]*C[2]-B[2]*C[0])+A[2]*(B[0]*C[1]-B[1]*C[0]))/6;}return s;};
const closed=m=>{const e=new Set(m.T.flatMap(t=>[0,1,2].map(k=>t[k]+'_'+t[(k+1)%3])));return m.T.every(t=>[0,1,2].every(k=>e.has(t[(k+1)%3]+'_'+t[k])));};
const fg=faceGroups(box);assert.equal(fg.count,6,'six faces');assert.ok(Math.abs(vol(box)-8)<1e-9,'box volume '+vol(box));
const top=new Set(box.T.map((_,i)=>i).filter(i=>fg.N[i][2]>.9));assert.equal(top.size,2);
const ex=extrude(box,top,1);assert.ok(closed(ex.mesh),'extrude closed');assert.ok(Math.abs(vol(ex.mesh)-12)<1e-6,'extrude volume '+vol(ex.mesh));
const exIn=extrude(box,top,-.5);assert.ok(closed(exIn.mesh));assert.ok(Math.abs(vol(exIn.mesh)-6)<1e-6,'push in volume '+vol(exIn.mesh));
const ins=inset(box,top,.25);assert.ok(closed(ins.mesh),'inset closed');assert.ok(Math.abs(vol(ins.mesh)-8)<1e-9,'inset keeps volume');
const bv=bevel(box,top,.2);assert.ok(closed(bv.mesh),'bevel closed');const v=vol(bv.mesh);assert.ok(v<8&&v>7.5,'bevel volume '+v);
assert.ok(closed(push(box,top,.3).mesh));assert.equal(remove(box,top).mesh.T.length,10);
const chain=extrude(inset(box,top,.5).mesh,top,1.2);assert.ok(closed(chain.mesh)&&Math.abs(vol(chain.mesh)-(8+1.2))<0.9*1.2*1.2+1e-6+4*1.2*0.0+3.3,'inset then extrude');
const b=toBuffers(ex.mesh);assert.equal(b.pos.length,ex.mesh.T.length*9);
console.log('polyedit ok');
{ /* divide keeps the surface joined, flatten makes one plane, facing picks a side */
  const { subdivide, flatten, facing, grow, fromBuffers: fb, triNormal } = await import('../src/polyedit.js');
  const P = [], I = [], q = [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]; for (let i = 0; i < 8; i++) P.push(i & 4 ? 1 : 0, i & 2 ? 1 : 0, i & 1 ? 1 : 0); for (const [a,b,c,d] of q) I.push(a,b,c,a,c,d);
  const m = fb(P, I), up = facing(m, [0,1,0]); if (up.size !== 2) throw new Error('facing found ' + up.size + ' triangles on top');
  const r = subdivide(m, up), E = new Set(); for (const t of r.mesh.T) for (let k = 0; k < 3; k++) E.add(t[k] + '_' + t[(k + 1) % 3]); for (const e of E) if (!E.has(e.split('_').reverse().join('_'))) throw new Error('divide left a gap at ' + e);
  if (r.sel.size !== 8) throw new Error('divide selected ' + r.sel.size); if (grow(m, up).size <= 2) throw new Error('grow did not grow');
  const b = { ...r.mesh, P: r.mesh.P.map((p, i) => p[1] === 1 ? [p[0], 1 + (i % 3) * .1, p[2]] : p) }, f = flatten(b, r.sel).mesh, n = [...r.sel].map(t => triNormal(f, t)); for (const x of n) if (Math.abs(x[0]*n[0][0] + x[1]*n[0][1] + x[2]*n[0][2] - 1) > 1e-6) throw new Error('flatten is not flat');
  console.log('divide, flatten, facing ok');
}
{ /* cuts, tunnels, holes and points on the same 2 m box */
  const { slice, bridge, fill, holes, linked, weld, movePoints, flip, relax, subdivide } = await import('../src/polyedit.js');
  const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} is not ${b}`), side = z => new Set(box.T.map((_, i) => i).filter(i => fg.N[i][2] * z > .9));
  const cut = slice(box, [0, 0, .25], [0, 0, 1]); assert.ok(closed(cut.mesh), 'slice stays closed'); near(vol(cut.mesh), 8, 'slice keeps the volume'); assert.ok(cut.mesh.P.filter(p => Math.abs(p[2] - .25) < 1e-9).length >= 8);
  const half = slice(box, [0, 0, .25], [.3, .2, 1], { keep: -1 }); assert.ok(closed(half.mesh), 'half is closed again'); assert.ok(vol(half.mesh) < 5.2 && vol(half.mesh) > 4.8, 'half volume ' + vol(half.mesh));
  assert.throws(() => slice(box, [0, 0, 9], [0, 0, 1]), /misses/);
  const ins2 = inset(inset(box, side(1), .5).mesh, side(-1), .5).mesh, both = new Set([...side(1), ...side(-1)]), tun = bridge(ins2, both); assert.ok(closed(tun.mesh), 'tunnel is closed'); near(vol(tun.mesh), 8 - 1 * 1 * 2, 'tunnel volume');
  const a = subdivide(inset(box, side(1), .5).mesh, side(1)), low = new Set(a.mesh.T.map((_, i) => i).filter(i => a.mesh.T[i].every(v => a.mesh.P[v][2] === -1))), b2 = inset(a.mesh, low, .5), uneven = bridge(b2.mesh, new Set([...a.sel, ...low]));
  assert.ok(closed(uneven.mesh), 'rims with 8 and 4 points join'); near(vol(uneven.mesh), 6, 'uneven tunnel volume');
  assert.throws(() => bridge(box, side(1)), /two faces/);
  const open = remove(box, side(1)).mesh; assert.equal(holes(open).length, 1); const shut = fill(open).mesh; assert.ok(closed(shut), 'fill closes'); near(vol(shut), 8, 'fill volume'); assert.throws(() => fill(box), /no open edge/);
  assert.equal(linked(box, new Set([0])).size, 12);
  const up = movePoints(box, [4, 5, 6, 7], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1]).mesh; near(vol(up), 12, 'moved points');
  const roof = weld(box, [4, 5, 6, 7]).mesh; assert.ok(closed(roof), 'weld to a pyramid stays closed'); near(vol(roof), 8 / 3, 'pyramid volume');
  assert.equal(weld(box, box.P.map((_, i) => i), .01).joined, 0); near(vol(flip(box, new Set(box.T.keys())).mesh), -8, 'inside out'); assert.ok(vol(relax(box, box.P.keys()).mesh) < 8);
  console.log('slice, bridge, fill, weld and points ok');
}
