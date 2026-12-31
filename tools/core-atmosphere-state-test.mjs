import test from 'node:test';import assert from 'node:assert/strict';import {horizontalDirection,skyFrame,skyLatitude,atmosphereState,opticalCloudLight,MOON_PHASE} from '../src/core/atmosphere-state.js';
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
test('fictional equinox sun correctly rises east, sets west and culminates north at SA regional latitudes',()=>{
 for(const region of ['capetown','johannesburg','durban','robben',null]){const lat=skyLatitude(region),early=horizontalDirection(6,lat),noon=horizontalDirection(12,lat),late=horizontalDirection(18,lat);
 near(early[0],1);near(early[1],0);near(late[0],-1);near(late[1],0);near(noon[1],Math.cos(lat*Math.PI/180));assert.ok(noon[2]<0);
 for(let h=0;h<=24;h+=.25){const s=atmosphereState(h,lat);near(Math.hypot(...s.sun),1);near(Math.hypot(...s.moon),1);assert.ok(s.phase>.75&&s.phase<1);}}
 assert.ok(horizontalDirection(12,skyLatitude('capetown'))[1]<horizontalDirection(12,skyLatitude('johannesburg'))[1]);
});
test('procedural sky equatorial frame remains orthogonal, rotates coherently and southern pole has correct altitude',()=>{
 const lat=-33.9;for(const h of [0,6,12,18,24]){const m=skyFrame(h,lat),cols=[[m[0],m[3],m[6]],[m[1],m[4],m[7]],[m[2],m[5],m[8]]];for(const c of cols)near(Math.hypot(...c),1);near(dot(cols[0],cols[1]),0);near(dot(cols[0],cols[2]),0);near(dot(cols[1],cols[2]),0);near(-m[7],-Math.sin(lat*Math.PI/180));near(-m[8],Math.cos(lat*Math.PI/180));}
 assert.notDeepEqual(skyFrame(1,lat),skyFrame(7,lat));skyFrame(0,lat).forEach((v,i)=>near(v,skyFrame(24,lat)[i]));
});
test('illustrative waxing moon has stable phase and no direct moonlight below horizon; urban clouds scatter restrained warm light',()=>{
 near(MOON_PHASE,.8535533905932737);const a=opticalCloudLight({sunY:-.4,moonY:-.2,cover:.3,town:0}),b=opticalCloudLight({sunY:-.4,moonY:.65,cover:.3,town:0}),city=opticalCloudLight({sunY:-.4,moonY:.65,cover:.3,town:1}),day=opticalCloudLight({sunY:.7,cover:.3}),storm=opticalCloudLight({sunY:.7,cover:1,gloom:.9});
 assert.ok(a.lit.every(v=>v<=.003));assert.ok(b.lit[2]>a.lit[2]);assert.ok(city.shade[0]>b.shade[0]&&city.shade[2]-b.shade[2]<city.shade[0]-b.shade[0]);assert.ok(day.lit[0]>storm.lit[0]&&storm.lit[0]>0);
 for(const h of [-1,-.3,-.08,0,.08,.3,1])for(const cloud of [0,.5,1]){const s=opticalCloudLight({sunY:h,moonY:.5,cover:cloud,town:1});assert.ok([...s.lit,...s.shade].every(v=>Number.isFinite(v)&&v>=0&&v<3));}
});

test('water binds the live optical sky holders only in cinematic streamed mode, then restores legacy holders',async()=>{const {Water}=await import('../src/core/water.js'),{makeShared}=await import('../src/core/glsl.js'),shared=makeShared(),w=new Water(shared,{uniforms:{},hAt:()=>0},{});const old=Object.fromEntries(w.skyKeys.map(k=>[k,w.u[k]]));assert.notEqual(w.u.uSun,shared.uSun);shared.uSkyPhoto.value=1;w.syncOpticalSky();for(const k of w.skyKeys)assert.equal(w.u[k],shared[k]);shared.uSun.value.set(.5,.5,.5);assert.deepEqual(w.u.uSun.value.toArray(),[.5,.5,.5]);shared.uSkyPhoto.value=0;w.syncOpticalSky();for(const k of w.skyKeys)assert.equal(w.u[k],old[k]);w.mesh.geometry.dispose();w.mat.dispose();});
