import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {parse,compile,build,LIMITS} from '../../src/adjexpr.js';
import {validatePlugin} from '../../src/plugins.js';

const N = ['r','g','b','l','x','y','amt'];
const val = (src,vars = []) => { const f = compile(parse(src,N),N); return f([0,0,0,0,0,0,0].map((z,i) => vars[i] ?? z)); };
const plugin = over => ({n0fx:1,id:'tt.demo',name:'Demo',version:'1.0.0',apiVersion:1,author:'t',licence:'CC0-1.0',kind:'adjustment',
  params:[{k:'amt',t:'r',label:'Amount',min:0,max:100,def:50}],adjustment:{pixel:{r:'1-r',g:'g',b:'mix(b,1,amt/100)'}},...over});

test('formulas: arithmetic, precedence, functions', () => {
  assert.equal(val('1+2*3'),7); assert.equal(val('(1+2)*3'),9); assert.equal(val('-r+1',[0.25]),0.75);
  assert.equal(val('clamp(5,0,1)'),1); assert.equal(val('mix(0,10,0.5)'),5); assert.equal(val('smoothstep(0,1,0.5)'),0.5);
  assert.equal(val('amt/100',[0,0,0,0,0,0,40]),0.4);
});
test('formulas: divide by zero is 0, never Infinity or NaN', () => { assert.equal(val('1/0'),0); assert.equal(val('r/(g-g)',[1]),0); });
test('formulas: nothing but arithmetic can be written', () => {
  for (const bad of ['constructor','r.x','__proto__','eval(1)','Math.sin(1)','this','r;g','r=1','[1]','{}','"a"','r?1:2','r**2','alert(1)','window','a b'])
    assert.throws(() => parse(bad,N),Error,bad);
});
test('formulas: unknown names and wrong arity say what to fix', () => {
  assert.throws(() => parse('foo+1',N),/not a known name/);
  assert.throws(() => parse('mix(1,2)',N),/takes 3 values/);
  assert.throws(() => parse('(1+2',N),/Expected "\)"/);
  assert.throws(() => parse('',N),/empty/);
});
test('formulas: size and depth are bounded', () => {
  assert.throws(() => parse('1+'.repeat(LIMITS.chars)+'1',N),/longer than/);
  assert.throws(() => parse('('.repeat(20)+'1'+')'.repeat(20),N),/nests/);
  assert.throws(() => parse(Array(60).fill('r').join('+'),N),/too large/);
});

test('build: a plugin becomes a definition that changes pixels the way its formulas say', () => {
  const r = build(plugin()); assert.deepEqual(r.errors,[]);
  const px = new Uint8ClampedArray([255,0,0,255, 0,0,0,0]);
  r.def.apply(px,{amt:100},{w:2,h:1});
  assert.deepEqual([...px],[0,0,255,255, 0,0,0,0]);   /* r inverted, b mixed to 1 at amt 100; transparent pixel untouched */
});
test('build: a missing channel formula leaves that channel alone', () => {
  const r = build(plugin({adjustment:{pixel:{r:'0'}}})); const px = new Uint8ClampedArray([200,100,50,255]); r.def.apply(px,{amt:0},{w:1,h:1});
  assert.deepEqual([...px],[0,100,50,255]);
});
test('build: position variables run across the layer', () => {
  const r = build(plugin({adjustment:{pixel:{r:'x',g:'y',b:'0'}}})); const px = new Uint8ClampedArray(4*4).fill(255); r.def.apply(px,{amt:0},{w:2,h:2});
  assert.ok(px[0] < px[4] && px[1] < px[9]);
});
test('build: errors name the channel and the problem', () => {
  assert.match(build(plugin({adjustment:{pixel:{r:'nope(1)'}}})).errors[0],/pixel\.r: "nope" is not a function/);
  assert.match(build(plugin({params:[{k:'r',t:'r',label:'X',min:0,max:1,def:0}]})).errors[0],/clashes with a built-in name/);
  assert.match(build(plugin({params:[{k:'c',t:'color',label:'X',def:'#ffffff'}]})).errors[0],/slider/);
  assert.match(build({kind:'adjustment'}).errors[0],/needs an "adjustment" object/);
});

test('validator: adjustment kind is accepted, extra glsl is only a warning, missing apiVersion is rejected', () => {
  assert.equal(validatePlugin(plugin()).ok,true);
  assert.ok(validatePlugin(plugin({glsl:'x'})).warnings.some(w => /ignored/.test(w)));
  assert.equal(validatePlugin(plugin({apiVersion:2})).ok,false);
  assert.equal(validatePlugin(plugin({adjustment:{pixel:{r:'eval(1)'}}})).ok,false);
});
test('shipped plugins and the starter template all validate', () => {
  for (const dir of ['plugins/examples','plugins/templates']) for (const f of readdirSync(dir).filter(n => n.endsWith('.n0fx'))) {
    const r = validatePlugin(JSON.parse(readFileSync(dir+'/'+f,'utf8'))); assert.equal(r.ok,true,f+': '+r.errors.join('; '));
  }
});
