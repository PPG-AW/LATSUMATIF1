const { evaluate } = require('mathjs');

// ---------- LaTeX -> math.js expression ----------
function latexToMath(s) {
  s = (s || '').replace(/\\,/g, ' ');
  let i = 0;
  const len = s.length;
  function parseArg() {
    if (i < len && s[i] === '{') {
      i++;
      let inner = '';
      while (i < len && s[i] !== '}') inner += parsePrimary();
      if (i < len) i++;
      return inner;
    }
    return parsePrimary();
  }
  function parsePrimary() {
    if (i >= len) return '';
    const c = s[i];
    if (c === '\\') {
      i++;
      let cmd = '';
      while (i < len && /[a-zA-Z]/.test(s[i])) { cmd += s[i]; i++; }
      switch (cmd) {
        case 'frac': case 'dfrac': case 'tfrac': case 'cfrac': {
          const n = parseArg(), d = parseArg();
          return '(' + n + ')/(' + d + ')';
        }
        case 'sqrt': {
          const a = parseArg();
          return 'sqrt(' + a + ')';
        }
        case 'cdot': case 'times': case 'cdotp': case 'ast': case 'centerdot': return '*';
        case 'left': case 'right': case 'middle': case 'big': case 'Big':
        case 'bigl': case 'bigr': case 'Bigl': case 'Bigr': case 'biggl': case 'biggr':
        case 'Biggl': case 'Biggr': return '';
        case 'quad': case 'qquad': case 'space': case ':': case ';': return ' ';
        case 'text': case 'mathrm': case 'operatorname': case 'textup': {
          let inner = parseArg();
          return inner;
        }
        case 'pi': return 'pi';
        case 'ne': return '!=';
        case 'ge': return '>=';
        case 'le': return '<=';
        case 'pm': return '+-';
        default: return '';
      }
    } else if (c === '^') {
      i++;
      const e = parseArg();
      return '^(' + e + ')';
    } else if (c === '_') {
      i++;
      parseArg();
      return '';
    } else if (c === '{') {
      i++;
      let inner = '';
      while (i < len && s[i] !== '}') inner += parsePrimary();
      if (i < len) i++;
      return '(' + inner + ')';
    } else if (c === ' ' || c === '\u00a0') {
      i++;
      return '';
    } else {
      i++;
      return c;
    }
  }
  let out = '';
  while (i < len) out += parsePrimary();
  // insert explicit multiplication between juxtaposed operands
  out = insertMult(out);
  return out;
}

function insertMult(expr) {
  // protect function calls 'sqrt(' (multi-letter) from being split
  expr = expr.replace(/sqrt\(/g, '\u00a7(');
  // tokenize: multi-digit numbers stay together; each letter is its own id token
  const toks = [];
  for (let k = 0; k < expr.length;) {
    const ch = expr[k];
    if (/[0-9.]/.test(ch)) { let j = k; while (j < expr.length && /[0-9.]/.test(expr[j])) j++; toks.push({ t: 'num', v: expr.slice(k, j) }); k = j; }
    else if (/[a-zA-Z]/.test(ch)) { toks.push({ t: 'id', v: ch }); k++; }
    else if (ch === '(') { toks.push({ t: 'open', v: '(' }); k++; }
    else if (ch === ')') { toks.push({ t: 'close', v: ')' }); k++; }
    else if (ch === '\u00a7') { toks.push({ t: 'func', v: '\u00a7' }); k++; }
    else { toks.push({ t: 'op', v: ch }); k++; }
  }
  let out = '';
  let prev = '';
  const P = t => (t === 'num' || t === 'id' || t === 'close');
  for (const tk of toks) {
    let need = false;
    if (prev !== '' && P(prev) && (tk.t === 'num' || tk.t === 'id' || tk.t === 'open' || tk.t === 'func')) need = true;
    if (need) out += '*';
    out += (tk.t === 'func') ? 'sqrt' : tk.v;
    prev = tk.t;
  }
  return out;
}

function evl(exprStr, vars) {
  try {
    const res = evaluate(exprStr, vars || {});
    if (typeof res === 'object' && res !== null && res.re !== undefined) return res.re; // complex -> real part
    return res;
  } catch (e) {
    return null;
  }
}
function closeNum(a, b) {
  if (a == null || b == null) return false;
  return Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
}
// random test points for symbolic vars
function randVars(list) {
  return list.map(v => {
    const o = {};
    for (const k of v) o[k] = 0.5 + Math.random() * 4.5;
    return o;
  });
}

// equivalent: true if latexA and latexB produce same values at all points
function equiv(latexA, latexB, varsList) {
  const A = latexToMath(latexA);
  const B = latexToMath(latexB);
  for (const v of varsList) {
    const a = evl(A, v), b = evl(B, v);
    if (!closeNum(a, b)) return false;
  }
  return true;
}

module.exports = { latexToMath, evl, closeNum, equiv, randVars, insertMult };

// ---------- quick self test ----------
if (require.main === module) {
  const tests = [
    // q1 symbolic (random a,b,c)
    ['\\frac{24 a^{3} b^{-2} c^{5}}{8 a^{-2} b c^{3}}', '3 a^{5} b^{-3} c^{2}', ['a','b','c']],
    ['\\frac{3 a^{5} c^{2}}{b^{3}}', '3 a^{5} b^{-3} c^{2}', ['a','b','c']], // equivalent alternative
    ['3\\frac{a^{5} b^{-3} c^{2}}{ }', '3 a^{5} b^{-3} c^{2}', ['a','b','c']],
    // q2 numeric (no vars - compare at fixed values)
    ['\\frac{25}{8}', '\\frac{25}{8}', null],
    ['3.125', '\\frac{25}{8}', null],
    // q3 symbolic
    ['(\\frac{a^{1/3}}{b})^{3/5} \\times (\\frac{a^{-7/5}}{b^{1/2}})^{-2}', 'a^{3} b^{2/5}', ['a','b']],
    // q4 radical numeric
    ['\\sqrt{32}+\\sqrt{75}-\\sqrt{18}-7\\sqrt{3}', '\\sqrt{2}-2\\sqrt{3}', null],
    // q5a
    ['\\frac{5}{\\sqrt{2}}', '\\frac{5\\sqrt{2}}{2}', null],
    // q5b
    ['\\frac{\\sqrt{6}+2}{\\sqrt{6}-2}', '5+2\\sqrt{6}', null],
    ['\\frac{10+4\\sqrt{6}}{2}', '5+2\\sqrt{6}', null],
  ];
  for (const [A, B, vars] of tests) {
    const v = vars ? randVars([vars, vars, vars, vars, vars]) : [{}, {}, {}, {}, {}];
    const ok = equiv(A, B, v);
    console.log((ok ? 'OK  ' : 'FAIL'), A, '  ==  ', B);
    if (!ok) {
      console.log('   A->', latexToMath(A));
      console.log('   B->', latexToMath(B));
      console.log('   valsA', v.map(o => evl(latexToMath(A), o)));
      console.log('   valsB', v.map(o => evl(latexToMath(B), o)));
    }
  }
  console.log('\nConversions:');
  for (const s of ['\\frac{24 a^{3} b^{-2} c^{5}}{8 a^{-2} b c^{3}}',
                   '\\sqrt{32}+\\sqrt{75}-\\sqrt{18}-7\\sqrt{3}',
                   '5+2\\sqrt{6}',
                   '\\frac{5\\sqrt{2}}{2}',
                   'a^{3} b^{2/5}',
                   '(\\frac{a^{1/3}}{b})^{3/5}']) {
    console.log('  ', s, '=>', latexToMath(s));
  }
}
