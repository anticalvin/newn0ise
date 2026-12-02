/* Safe expression language for declarative Studio adjustment plugins (.n0fx kind "adjustment").
   A plugin gives three formulas, one for each of r, g and b. They are parsed here into a small tree and evaluated by this file.
   There is no eval, no Function(), no property access and no loops: a formula can only do arithmetic on numbers. Pure (no DOM), so the
   app, the validator tool and the tests all run the same code.

   Variables: r g b (0..1, the pixel), l (luma, 0..1), x y (position across the layer, 0..1), plus every plugin parameter by its key.
   Operators: + - * / and brackets. Functions: min max abs clamp mix pow sqrt floor fract sin cos sign step smoothstep.
   Results are clamped to 0..1; a result that is not a number becomes 0. */
export const LIMITS = {chars: 240, nodes: 80, depth: 12};
export const VARIABLES = ['r', 'g', 'b', 'l', 'x', 'y'];
export const FUNCTIONS = {
  min: [2, Math.min], max: [2, Math.max], abs: [1, Math.abs], clamp: [3, (v, a, b) => Math.min(b, Math.max(a, v))],
  mix: [3, (a, b, t) => a + (b - a) * t], pow: [2, (a, b) => Math.pow(Math.abs(a), b) * (a < 0 && Math.round(b) === b && b % 2 ? -1 : 1)],
  sqrt: [1, v => Math.sqrt(Math.max(0, v))], floor: [1, Math.floor], fract: [1, v => v - Math.floor(v)], sin: [1, Math.sin], cos: [1, Math.cos],
  sign: [1, Math.sign], step: [2, (e, v) => v < e ? 0 : 1],
  smoothstep: [3, (a, b, v) => { if (a === b) return v < a ? 0 : 1; const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }]
};

function tokenize(src) {
  const out = [], re = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|([-+*/(),]))/y;
  let i = 0;
  while (i < src.length) {
    if (/^\s*$/.test(src.slice(i))) break;
    re.lastIndex = i; const m = re.exec(src);
    if (!m) throw Error('Unexpected "' + src.slice(i).trim()[0] + '". A formula can use numbers, names, + - * / ( ) and functions.');
    if (m[1] !== undefined) out.push({t: 'n', v: parseFloat(m[1])}); else if (m[2] !== undefined) out.push({t: 'i', v: m[2]}); else out.push({t: 'p', v: m[3]});
    i = re.lastIndex;
  }
  return out;
}

/* parse(src, names) -> tree. `names` are the variable names allowed (built-in variables and parameter keys). Throws an Error that says what to fix. */
export function parse(src, names) {
  if (typeof src !== 'string' || !src.trim()) throw Error('The formula is empty. Write something like "r * 0.8 + 0.1".');
  if (src.length > LIMITS.chars) throw Error('The formula is longer than ' + LIMITS.chars + ' characters. Shorten it.');
  const toks = tokenize(src); let at = 0, nodes = 0;
  const peek = () => toks[at], take = () => toks[at++];
  const count = () => { if (++nodes > LIMITS.nodes) throw Error('The formula is too large (over ' + LIMITS.nodes + ' operations). Simplify it.'); };
  const expect = v => { const t = take(); if (!t || t.t !== 'p' || t.v !== v) throw Error('Expected "' + v + '" in the formula.'); };
  function expr(d) {
    if (d > LIMITS.depth) throw Error('The formula nests brackets more than ' + LIMITS.depth + ' deep.');
    let a = term(d);
    while (peek() && peek().t === 'p' && (peek().v === '+' || peek().v === '-')) { const op = take().v; count(); a = {op, a, b: term(d)}; }
    return a;
  }
  function term(d) {
    let a = unary(d);
    while (peek() && peek().t === 'p' && (peek().v === '*' || peek().v === '/')) { const op = take().v; count(); a = {op, a, b: unary(d)}; }
    return a;
  }
  function unary(d) {
    if (peek() && peek().t === 'p' && peek().v === '-') { take(); count(); return {op: 'neg', a: unary(d)}; }
    return atom(d);
  }
  function atom(d) {
    const t = take(); if (!t) throw Error('The formula ends too early. Check for a missing value after an operator.');
    count();
    if (t.t === 'n') return {num: t.v};
    if (t.t === 'p' && t.v === '(') { const e = expr(d + 1); expect(')'); return e; }
    if (t.t === 'i') {
      if (peek() && peek().t === 'p' && peek().v === '(') {
        const f = FUNCTIONS[t.v]; if (!f) throw Error('"' + t.v + '" is not a function. Available: ' + Object.keys(FUNCTIONS).join(', ') + '.');
        take(); const args = [];
        if (!(peek() && peek().t === 'p' && peek().v === ')')) { args.push(expr(d + 1)); while (peek() && peek().t === 'p' && peek().v === ',') { take(); args.push(expr(d + 1)); } }
        expect(')');
        if (args.length !== f[0]) throw Error(t.v + '() takes ' + f[0] + ' value' + (f[0] === 1 ? '' : 's') + ', found ' + args.length + '.');
        return {fn: t.v, args};
      }
      if (!names.includes(t.v)) throw Error('"' + t.v + '" is not a known name. Use r, g, b, l, x, y or one of your parameter keys (' + (names.filter(n => !VARIABLES.includes(n)).join(', ') || 'none defined') + ').');
      return {v: t.v};
    }
    throw Error('Unexpected "' + t.v + '" in the formula.');
  }
  const tree = expr(0);
  if (at < toks.length) throw Error('Unexpected "' + toks[at].v + '" after the end of the formula. Check brackets and operators.');
  return tree;
}

/* compile a tree into a function of one array: [r,g,b,l,x,y,...params]. Plain closures; nothing is generated as code. */
export function compile(tree, names) {
  const go = n => {
    if ('num' in n) { const v = n.num; return () => v; }
    if ('v' in n) { const i = names.indexOf(n.v); return v => v[i]; }
    if ('fn' in n) { const f = FUNCTIONS[n.fn][1], a = n.args.map(go); return a.length === 1 ? v => f(a[0](v)) : a.length === 2 ? v => f(a[0](v), a[1](v)) : v => f(a[0](v), a[1](v), a[2](v)); }
    const a = go(n.a);
    if (n.op === 'neg') return v => -a(v);
    const b = go(n.b);
    switch (n.op) { case '+': return v => a(v) + b(v); case '-': return v => a(v) - b(v); case '*': return v => a(v) * b(v); default: return v => { const d = b(v); return d === 0 ? 0 : a(v) / d; }; }
  };
  return go(tree);
}

const K_RE = /^[a-z][a-z0-9]{0,11}$/;
/* Validate the "adjustment" block of a plugin and the params it may use. Returns {errors, def}; def is ready for StudioAdjust.register. */
export function build(plugin) {
  const errors = [], A = plugin.adjustment;
  if (!A || typeof A !== 'object' || Array.isArray(A)) return {errors: ['An adjustment plugin needs an "adjustment" object: {"pixel":{"r":"…","g":"…","b":"…"}}.']};
  const params = Array.isArray(plugin.params) ? plugin.params : [];
  const keys = [];
  params.forEach((p, i) => {
    const at = 'params[' + i + ']';
    if ((p.t || 'r') !== 'r') errors.push(at + ' ("' + p.k + '") must be a slider (t "r"). Adjustment plugins support slider parameters only.');
    else if (VARIABLES.includes(p.k)) errors.push(at + '.k "' + p.k + '" clashes with a built-in name (' + VARIABLES.join(', ') + '). Pick another.');
    else if (K_RE.test(p.k || '')) keys.push(p.k);
  });
  const names = [...VARIABLES, ...keys], fns = {};
  const px = A.pixel;
  if (!px || typeof px !== 'object') errors.push('"adjustment.pixel" is required: {"r":"formula","g":"formula","b":"formula"}.');
  else for (const c of ['r', 'g', 'b']) {
    if (px[c] == null) { fns[c] = null; continue; }   /* a missing channel is left unchanged */
    try { fns[c] = compile(parse(px[c], names), names); } catch (e) { errors.push('adjustment.pixel.' + c + ': ' + e.message); }
  }
  if (A.group != null && !(typeof A.group === 'string' && A.group.length <= 24)) errors.push('"adjustment.group" must be short text.');
  if (errors.length) return {errors};
  const def = {
    label: String(plugin.name).slice(0, 40),
    params: params.map(p => ({k: p.k, label: p.label, min: p.min, max: p.max, def: p.def, step: p.step || 1, unit: p.unit || ''})),
    apply(data, p, ctx) {
      const v = new Float64Array(names.length), w = ctx && ctx.w || 1, h = ctx && ctx.h || 1;
      keys.forEach((k, i) => { v[VARIABLES.length + i] = p[k]; });
      const fr = fns.r, fg = fns.g, fb = fns.b, cl = n => n > 1 ? 1 : n < 0 || n !== n ? 0 : n;
      for (let i = 0, n = 0; i < data.length; i += 4, n++) {
        if (!data[i + 3]) continue;
        const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
        v[0] = r; v[1] = g; v[2] = b; v[3] = .2126 * r + .7152 * g + .0722 * b; v[4] = (n % w + .5) / w; v[5] = (Math.floor(n / w) + .5) / h;
        if (fr) data[i] = cl(fr(v)) * 255; if (fg) data[i + 1] = cl(fg(v)) * 255; if (fb) data[i + 2] = cl(fb(v)) * 255;
      }
      return data;
    }
  };
  return {errors, def};
}
