// n0ise modeling kit, layer 6: the script language. A tiny declarative "pipe" syntax, parsed here into a tree (own grammar, own error messages).
//
//   flange = cyl(2, 0.4, 48)          # a name for a value; # starts a comment
//     | cut(cyl(0.5, 1))              # a line starting with | continues the line above
//     | bevel(0.05, top_rim)
//     | mat("steel", "#9aa7b4", 1, 0.3)
//
// Values: numbers, "text", true/false, [lists], names, and calls name(arg, key=value). Arithmetic + - * / % works on numbers.
// Comparisons < > <= >= == != and the words and, or, not give true or false; if(test, a, b) picks one.
// fn name(a, b) on its own line opens a block: work through several lines, end with the answer, close with end.
export class ScriptError extends Error {
  constructor(message, line, col, code = 'SCRIPT', hint = '') { super(message); this.line = line || 1; this.col = col || 1; this.code = code; this.hint = hint; }
}

const OPS = '()[],=|+-*/%<>', OPS2 = ['<=', '>=', '==', '!='];
export function tokenize(src) {
  const toks = []; let i = 0, line = 1, col = 1; const n = src.length;
  const err = (m, hint) => { throw new ScriptError(m, line, col, 'SYNTAX', hint); };
  const adv = (k = 1) => { for (let j = 0; j < k; j++) { if (src[i] === '\n') { line++; col = 1; } else col++; i++; } };
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r') { adv(); continue; }
    if (c === '\n') { toks.push({ t: 'nl', line, col }); adv(); continue; }
    if (c === '#' || (c === '/' && src[i + 1] === '/')) { while (i < n && src[i] !== '\n') adv(); continue; }
    const tok = { line, col };
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i)); tok.t = 'num'; tok.v = parseFloat(m[0]); adv(m[0].length);
      if (/^[A-Za-z_]/.test(src[i] || '')) err(`"${m[0]}${src[i]}…" is not a number.`, 'Put a space or an operator between a number and a name.');
      toks.push(tok); continue;
    }
    if (/[A-Za-z_]/.test(c)) { const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i)); tok.t = 'id'; tok.v = m[0]; adv(m[0].length); toks.push(tok); continue; }
    if (c === '"' || c === "'") {
      let j = i + 1, s = ''; while (j < n && src[j] !== c && src[j] !== '\n') { s += src[j]; j++; }
      if (src[j] !== c) err('This text is missing its closing quote.', `Close it with ${c}.`);
      tok.t = 'str'; tok.v = s; adv(j - i + 1); toks.push(tok); continue;
    }
    if (OPS2.includes(src.slice(i, i + 2))) { tok.t = src.slice(i, i + 2); adv(2); toks.push(tok); continue; }
    if (OPS.includes(c) || c === '.') { tok.t = c; adv(); toks.push(tok); continue; }
    err(`Unexpected "${c}".`, 'Scripts use names, numbers, "text", [lists], ( ) and | .');
  }
  toks.push({ t: 'eof', line, col });
  return toks;
}

export function parse(src) {
  const toks = tokenize(src); let p = 0, depth = 0;
  const peek = () => toks[p], at = (t) => toks[p].t === t;
  const err = (m, tk = toks[p], hint = '') => { throw new ScriptError(m, tk.line, tk.col, 'SYNTAX', hint); };
  const describe = tk => tk.t === 'eof' ? 'the end of the script' : tk.t === 'nl' ? 'the end of the line' : tk.t === 'id' ? `"${tk.v}"` : tk.t === 'str' ? 'some text' : tk.t === 'num' ? `the number ${tk.v}` : `"${tk.t}"`;
  const skipNl = () => { while (at('nl')) p++; };
  const expect = (t, what) => { if (!at(t)) err(`Expected ${what || '"' + t + '"'} but found ${describe(peek())}.`, peek(), t === ')' ? 'Check that every ( has a matching ).' : t === ']' ? 'Check that every [ has a matching ].' : ''); return toks[p++]; };
  // inside ( ) and [ ] a newline is just whitespace
  const gap = () => { if (depth > 0) skipNl(); };
  // does the next significant token (past newlines) continue this statement? i.e. it is a "|"
  const continues = () => { let q = p; while (toks[q].t === 'nl') q++; return toks[q].t === '|' ? q : -1; };

  const word = w => at('id') && toks[p].v === w && toks[p + 1].t !== '=' && toks[p + 1].t !== '(' || (at('id') && toks[p].v === w && w !== 'not' && toks[p + 1].t === '(');   // and, or, not stay usable as names
  function logic() { let l = both(); while (word('or')) { const op = toks[p++]; gap(); l = { t: 'or', l, r: both(), line: op.line, col: op.col }; } return l; }
  function both() { let l = truth(); while (word('and')) { const op = toks[p++]; gap(); l = { t: 'and', l, r: truth(), line: op.line, col: op.col }; } return l; }
  function truth() { if (at('id') && toks[p].v === 'not' && toks[p + 1].t !== '=' && toks[p + 1].t !== 'nl') { const tk = toks[p++]; return { t: 'not', v: truth(), line: tk.line, col: tk.col }; } return compare(); }
  function compare() { const l = add(); if (['<', '>', '<=', '>=', '==', '!='].includes(toks[p].t)) { const op = toks[p++]; gap(); return { t: 'bin', op: op.t, l, r: add(), line: op.line, col: op.col }; } return l; }

  function pipe() {
    const first = logic(), stages = [];
    for (;;) {
      if (depth === 0) { const q = continues(); if (q < 0) break; p = q; } else { skipNl(); if (!at('|')) break; }
      const bar = toks[p++]; skipNl(); const tk = peek();
      if (!at('id')) err(`After | write an operation such as bevel(0.1), found ${describe(tk)}.`, tk);
      const s = add();
      if (s.t === 'id') stages.push({ t: 'call', name: s.name, args: [], line: s.line, col: s.col, bare: true });
      else if (s.t === 'call') stages.push(s);
      else err('After | write an operation like cut(...), not a value.', bar);
    }
    return stages.length ? { t: 'pipe', first, stages, line: first.line, col: first.col } : first;
  }
  function add() { let l = mul(); while (at('+') || at('-')) { const op = toks[p++]; gap(); l = { t: 'bin', op: op.t, l, r: mul(), line: op.line, col: op.col }; } return l; }
  function mul() { let l = unary(); while (at('*') || at('/') || at('%')) { const op = toks[p++]; gap(); l = { t: 'bin', op: op.t, l, r: unary(), line: op.line, col: op.col }; } return l; }
  function unary() { if (at('-')) { const tk = toks[p++]; return { t: 'neg', v: unary(), line: tk.line, col: tk.col }; } return primary(); }
  function primary() {
    const tk = peek();
    if (tk.t === 'num') { p++; return { t: 'num', v: tk.v, line: tk.line, col: tk.col }; }
    if (tk.t === 'str') { p++; return { t: 'str', v: tk.v, line: tk.line, col: tk.col }; }
    if (tk.t === '[') { p++; depth++; skipNl(); const items = []; while (!at(']')) { items.push(pipe()); skipNl(); if (at(',')) { p++; skipNl(); } else if (!at(']')) err(`Expected "," or "]" in the list but found ${describe(peek())}.`, peek(), 'Separate list items with commas.'); } depth--; p++; return { t: 'list', items, line: tk.line, col: tk.col }; }
    if (tk.t === '(') {
      p++; depth++; skipNl(); const e = pipe(); skipNl();
      if (at(',')) { const items = [e]; while (at(',')) { p++; skipNl(); if (at(')')) break; items.push(pipe()); skipNl(); } depth--; expect(')'); return { t: 'list', items, line: tk.line, col: tk.col, tuple: true }; }
      depth--; expect(')'); return e;
    }
    if (tk.t === 'id') {
      p++;
      if (at('(')) {
        p++; depth++; skipNl(); const args = [];
        while (!at(')')) {
          let name = null; if (at('id') && toks[p + 1].t === '=') { name = toks[p].v; p += 2; skipNl(); }
          args.push({ name, value: pipe(), line: tk.line, col: tk.col }); skipNl();
          if (at(',')) { p++; skipNl(); } else if (!at(')')) err(`Expected "," or ")" in ${tk.v}(…) but found ${describe(peek())}.`, peek(), 'Separate arguments with commas.');
        }
        depth--; p++; return { t: 'call', name: tk.v, args, line: tk.line, col: tk.col };
      }
      let node = { t: 'id', name: tk.v, line: tk.line, col: tk.col };
      while (at('.') && toks[p + 1].t === 'id') { p++; const m = toks[p++]; node = { t: 'member', obj: node, name: m.v, line: m.line, col: m.col }; }   // island.top_center, chair_1.leg_fl
      return node;
    }
    err(`Expected a value but found ${describe(tk)}.`, tk, tk.t === 'nl' ? 'The line ends after an operator; put the rest on the same line or start the next line with |.' : '');
  }
  function params(name, what) {
    p++; depth++; skipNl(); const ps = [];
    while (!at(')')) {
      if (!at('id')) err(`Expected a parameter name in ${what} ${name}(…) but found ${describe(peek())}.`, peek(), `Write ${what} ${name}(width = 1, leg = 0.04).`);
      const pn = toks[p++].v; let def = null; if (at('=')) { p++; skipNl(); def = pipe(); } ps.push({ name: pn, def }); skipNl();
      if (at(',')) { p++; skipNl(); } else if (!at(')')) err(`Expected "," or ")" in ${what} ${name}(…) but found ${describe(peek())}.`, peek(), 'Separate parameters with commas.');
    }
    depth--; p++; return ps;
  }
  function statements(inBody) {
    const stmts = []; skipNl();
    while (!at('eof')) {
      const tk = peek();
      if (inBody && at('id') && tk.v === 'end' && toks[p + 1].t !== '=' && toks[p + 1].t !== '(') return stmts;
      if (at('id') && tk.v === 'fn' && toks[p + 1].t === 'id' && toks[p + 2].t === '(') {   // fn name(a, b = 1) = expression
        p++; const name = toks[p++].v; const ps = params(name, 'fn');
        if (at('nl')) {   // fn name(a, b) … end: several lines, and the last line is the answer
          const lines = statements(true); if (!(at('id') && peek().v === 'end')) err(`The function ${name} is missing its "end".`, tk, 'Close it with a line that says end.'); p++;
          if (!lines.length || lines.at(-1).t !== 'expr') err(`The last line of ${name} should be the shape or value it gives back.`, tk, 'End with the name of the finished shape on its own line, then end.');
          stmts.push({ t: 'fn', name, params: ps, body: { t: 'block', stmts: lines, line: tk.line, col: tk.col }, line: tk.line, col: tk.col }); if (!at('nl') && !at('eof')) err('Start a new line after end.', peek()); skipNl(); continue;
        }
        if (!at('=')) err(`Expected "=" after fn ${name}(…) but found ${describe(peek())}.`, peek(), 'Write fn name(a, b) = expression.'); p++;
        stmts.push({ t: 'fn', name, params: ps, body: pipe(), line: tk.line, col: tk.col });
      }
      else if (at('id') && tk.v === 'assembly' && toks[p + 1].t === 'id' && toks[p + 2].t === '(') {   // assembly name(a, b = 1) ... end
        p++; const name = toks[p++].v; const ps = params(name, 'assembly');
        if (!at('nl') && !at('eof')) err(`Expected the end of the line after assembly ${name}(…) but found ${describe(peek())}.`, peek(), 'The body goes on the next lines and closes with end.');
        const bodyStmts = statements(true);
        if (!(at('id') && peek().v === 'end')) err(`The assembly ${name} is missing its "end".`, tk, 'Close it with a line that says end.');
        p++; stmts.push({ t: 'assembly', name, params: ps, body: bodyStmts, line: tk.line, col: tk.col });
      }
      else if (at('id') && toks[p + 1].t === '=') { p += 2; const v = pipe(); stmts.push({ t: 'assign', name: tk.v, value: v, line: tk.line, col: tk.col }); }
      else stmts.push({ t: 'expr', value: pipe(), line: tk.line, col: tk.col });
      if (!at('nl') && !at('eof')) err(`Unexpected ${describe(peek())}. Each statement goes on its own line.`, peek(), 'Start a new line, or join lines with |.');
      skipNl();
    }
    return stmts;
  }
  return statements(false);
}
