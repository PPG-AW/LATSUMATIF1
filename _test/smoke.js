const { JSDOM } = require('jsdom');
const fs = require('fs');
const html = fs.readFileSync('/home/user/latihan-bilangan-berpangkat.html','utf8');

// remove external CDN script tags (they won't load in jsdom) and MathJax config
const domSrc = html
  .replace(/<script src="[^"]*"><\/script>/g, '')
  .replace(/<script>[\s\S]*?window\.MathJax[\s\S]*?<\/script>/, '');

const dom = new JSDOM(domSrc, { runScripts: 'dangerously', pretendToBeVisual: true });
const { window } = dom;
const doc = window.document;

// ---- stubs ----
window.MathJax = { typesetPromise: (els)=>Promise.resolve(), };
// math.js stub: a working evaluator (the node mathjs build misbehaves inside jsdom;
// in a real browser the CDN mathjs build is used and works).
window.math = {
  evaluate: function(expr, vars){
    vars = vars || {};
    // expr already has explicit *, ^(...), sqrt(...)
    let js = expr
      .replace(/\^\(/g, '**(')
      .replace(/\^(\d)/g, '**$1')
      .replace(/sqrt\(/g, 'Math.sqrt(');
    // substitute variable letters with literal values (only a,b,c,d present; Math.sqrt safe)
    for (const k of Object.keys(vars)) {
      js = js.split(k).join('(' + vars[k] + ')');
    }
    try {
      return (new Function('return (' + js + ');'))();
    } catch(e){ return null; }
  }
};

// MathQuill stub
function MQField(el){ this.el=el; this.val=''; this.mathquill=function(m){ if(m==='latex') return this.val; if(m==='write'){ this.val=String(arguments[1]); } }; }
window.MathQuill = { getInterface: ()=>({ MathField:(el,opt)=>{ const f=new MQField(el); el.mqf=f; return f; } }) };

// jQuery minimal stub
window.jQuery = window.$ = function(sel){ return { on:()=>{}, mathquill:()=>({ mathquill:(m)=> m==='latex' ? '' : undefined }) }; };
window.$.fn = {};

// --- load app.js into the window (it references DOMContentLoaded) ---
const appJs = fs.readFileSync('/home/user/_test/app.js','utf8');
try { window.eval(appJs); } catch(e){ console.log('EVAL ERROR in app.js:', e.message); process.exit(1); }

// trigger DOMContentLoaded
const evt = new window.Event('DOMContentLoaded', { bubbles:true });
doc.dispatchEvent(evt);

// wait a tick
setTimeout(()=>{
  try {
    const cards = doc.querySelectorAll('.card');
    console.log('cards rendered:', cards.length, '(expect 6)');
    const first = doc.querySelector('.card');
    const prompt = first.querySelector('.prompt').textContent;
    const math = first.querySelector('.qmath').textContent;
    console.log('first card prompt:', prompt);
    console.log('first card math:', math.trim());
    // tabs
    console.log('tabs:', doc.querySelectorAll('#tabs button').length, '(expect 6)');

    // simulate: set editor value to correct answer and click Periksa
    const q1v = first._v;
    const editor = first.editor;
    editor.val = q1v.answer; // set correct latex
    first.querySelector('.check').click();
    const fb = first.querySelector('.feedback').className;
    console.log('Q1 correct check feedback class:', fb, '(expect feedback good)');
    const doneShown = first.querySelector('.done-banner').classList.contains('show');
    console.log('Q1 done-banner shown:', doneShown, '(expect true)');

    // simulate wrong answer -> options shown
    editor.val = '3 a^{5} b^{3} c^{2}'; // a wrong option (drop negative)
    first.querySelector('.check').click();
    const wrapShown = first.querySelector('.opts-wrap').classList.contains('show');
    console.log('Q1 wrong -> options shown:', wrapShown, '(expect true)');
    const optCount = first.querySelectorAll('.opt').length;
    console.log('Q1 options rendered:', optCount, '(expect 5)');
    const diagShown = first.querySelector('.diag').classList.contains('show');
    console.log('Q1 diag auto-shown (matched wrong):', diagShown, '(expect true)');
    const diagText = first.querySelector('.diag').textContent;
    console.log('Q1 diag has materi keyword:', /Pangkat Negatif|pangkat negatif/i.test(diagText), '(expect true)');

    // click a correct option should show correct message
    const opts = first.querySelectorAll('.opt');
    opts[0].click();
    console.log('Q1 click correct opt -> err text:', first.querySelector('.diag .err').textContent);

    // test "Soal Serupa" button advances variant
    const before = first._vi;
    first.querySelector('.similar').click();
    console.log('Q1 similar: variant advanced', before, '->', first._vi, '(expect +1)');

    // Q2 numeric: set correct answer 25/8
    const card2 = doc.querySelectorAll('.card')[1];
    card2.editor.val = '\\frac{25}{8}';
    card2.querySelector('.check').click();
    console.log('Q2 correct feedback:', card2.querySelector('.feedback').className, '(expect feedback good)');

    // Q5b rationalize correct
    const card5b = doc.querySelectorAll('.card')[5];
    card5b.editor.val = '5+2\\sqrt{6}';
    card5b.querySelector('.check').click();
    console.log('Q5b correct feedback:', card5b.querySelector('.feedback').className, '(expect feedback good)');
    // Q5b unsimplified (10+4√6)/2 -> also correct value, no sqrt denom => accept (lenient)
    card5b.editor.val = '\\frac{10+4\\sqrt{6}}{2}';
    card5b.querySelector('.check').click();
    console.log('Q5b (10+4√6)/2 feedback:', card5b.querySelector('.feedback').className, '(expect feedback good, lenient)');

    // refpanel
    console.log('ref panel details:', doc.querySelectorAll('#refpanel details.ref').length, '(expect 15)');

    console.log('\nSMOKE TEST COMPLETE');
  } catch(e){
    console.log('RUNTIME ERROR:', e.stack);
    process.exit(1);
  }
}, 50);

// ---- additional form-check assertions ----
setTimeout(()=>{
  const cards = doc.querySelectorAll('.card');
  // Q4 (index 3): correct simplified -> good
  const c4 = cards[3]; c4._vi = 0; c4._v = c4._ex.qs[0];
  c4.editor.val = '\\sqrt{2}-2\\sqrt{3}';
  c4.querySelector('.check').click();
  console.log('Q4 simplified correct ->', c4.querySelector('.feedback').className, '(expect good)');
  // Q4 unsimplified original -> must be bad (form check)
  c4.editor.val = '\\sqrt{32}+\\sqrt{75}-\\sqrt{18}-7\\sqrt{3}';
  c4.querySelector('.check').click();
  console.log('Q4 unsimplified ->', c4.querySelector('.feedback').className, '(expect bad)');
  const c4d = c4.querySelector('.diag').textContent;
  console.log('Q4 diag mentions simplify/combine:', /disederhanakan|gabung|sejenis/i.test(c4d), '(expect true)');
  // Q5a (index 4): rationalized -> good; unrationalized -> bad
  const c5a = cards[4]; c5a._vi = 0; c5a._v = c5a._ex.qs[0];
  c5a.editor.val = '\\frac{5\\sqrt{2}}{2}';
  c5a.querySelector('.check').click();
  console.log('Q5a rationalized ->', c5a.querySelector('.feedback').className, '(expect good)');
  c5a.editor.val = '\\frac{5}{\\sqrt{2}}';
  c5a.querySelector('.check').click();
  console.log('Q5a unrationalized ->', c5a.querySelector('.feedback').className, '(expect bad)');
  // Q2 (index 1): wrong numeric answer -> options + matched
  const c2 = cards[1]; c2._vi = 0; c2._v = c2._ex.qs[0];
  c2.editor.val = '200';
  c2.querySelector('.check').click();
  console.log('Q2 wrong -> options shown:', c2.querySelector('.opts-wrap').classList.contains('show'), '(expect true)');
  console.log('Q2 matched diag:', /pangkat|b\^3|tanda/i.test(c2.querySelector('.diag').textContent), '(expect true)');
  console.log('ALL EXTRA CHECKS DONE');
}, 60);
