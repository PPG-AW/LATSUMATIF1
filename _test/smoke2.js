const { JSDOM } = require('jsdom');
const fs = require('fs');
const html = fs.readFileSync('/home/user/latihan-bilangan-berpangkat.html','utf8');
const domSrc = html
  .replace(/<script src="[^"]*"><\/script>/g, '')
  .replace(/<script>[\s\S]*?window\.MathJax[\s\S]*?<\/script>/, '');
const dom = new JSDOM(domSrc, { runScripts: 'dangerously', pretendToBeVisual: true });
const { window } = dom;
const doc = window.document;
window.MathJax = { typesetPromise: ()=>Promise.resolve() };
window.math = {
  evaluate: function(expr, vars){
    vars = vars || {};
    let js = expr.replace(/\^\(/g,'**(').replace(/\^(\d)/g,'**$1').replace(/sqrt\(/g,'Math.sqrt(');
    for (const k of Object.keys(vars)) js = js.split(k).join('('+vars[k]+')');
    try { return (new Function('return ('+js+');'))(); } catch(e){ return null; }
  }
};
function MQField(el){ this.el=el; this.val=''; this.mathquill=function(m){ if(m==='latex') return this.val; if(m==='write'){ this.val=String(arguments[1]); } }; }
window.MathQuill = { getInterface: ()=>({ MathField:(el)=>{ const f=new MQField(el); return f; } }) };
window.jQuery = window.$ = function(){ return { on:()=>{}, mathquill:()=>({ mathquill:(m)=> m==='latex' ? '' : undefined }) }; };
window.$.fn = {};

const appJs = fs.readFileSync('/home/user/_test/app.js','utf8');
window.eval(appJs);
doc.dispatchEvent(new window.Event('DOMContentLoaded', {bubbles:true}));

setTimeout(()=>{
  const cards = doc.querySelectorAll('.card');
  console.log('cards rendered:', cards.length, '(expect 6)');
  console.log('tabs:', doc.querySelectorAll('#tabs button').length, '(expect 6)');

  // Q1 (index 0): correct
  let c = cards[0]; c._vi=0; c._v=c._ex.qs[0];
  c.editor.val = c._v.answer;
  c.querySelector('.check').click();
  console.log('Q1 correct ->', c.querySelector('.feedback').className, '(expect good)');

  // Q1 wrong -> options + diag
  c.editor.val = '6 a^{2} b^{3} c^{4}'; // sign error option (drop negative)
  c.querySelector('.check').click();
  console.log('Q1 wrong -> opts shown:', c.querySelector('.opts-wrap').classList.contains('show'), '(expect true)');
  console.log('Q1 matched neg:', /Pangkat Negatif|pangkat negatif/i.test(c.querySelector('.diag').textContent), '(expect true)');

  // Q1 similar advances
  const before=c._vi; c.querySelector('.similar').click();
  console.log('Q1 similar advanced:', before,'->',c._vi,'(expect +1)');

  // Q2 (index 1) correct 9/4
  c=cards[1]; c._vi=0; c._v=c._ex.qs[0];
  c.editor.val='\\frac{9}{4}';
  c.querySelector('.check').click();
  console.log('Q2 correct 9/4 ->', c.querySelector('.feedback').className, '(expect good)');
  // Q2 wrong 36
  c.editor.val='36';
  c.querySelector('.check').click();
  console.log('Q2 wrong 36 -> opts shown:', c.querySelector('.opts-wrap').classList.contains('show'), '(expect true)');

  // Q4 (index 3) correct and unsimplified-rejected
  c=cards[3]; c._vi=0; c._v=c._ex.qs[0];
  c.editor.val='-2\\sqrt{3}';
  c.querySelector('.check').click();
  console.log('Q4 correct -2√3 ->', c.querySelector('.feedback').className, '(expect good)');
  c.editor.val='3\\sqrt{3}+2\\sqrt{3}-5\\sqrt{3}-2\\sqrt{3}';
  c.querySelector('.check').click();
  console.log('Q4 uncombined ->', c.querySelector('.feedback').className, '(expect bad)');

  // Q5A (index 4) correct & unrationalized rejected
  c=cards[4]; c._vi=0; c._v=c._ex.qs[0];
  c.editor.val='\\frac{7\\sqrt{3}}{3}';
  c.querySelector('.check').click();
  console.log('Q5A correct ->', c.querySelector('.feedback').className, '(expect good)');
  c.editor.val='\\frac{7}{\\sqrt{3}}';
  c.querySelector('.check').click();
  console.log('Q5A unrationalized ->', c.querySelector('.feedback').className, '(expect bad)');

  // Q5B (index 5) correct; unsimplified-rejected
  c=cards[5]; c._vi=0; c._v=c._ex.qs[0]; // qs[0] = (√5+1)/(√5-1)
  c.editor.val='\\frac{3}{2}+\\frac{\\sqrt{5}}{2}';
  c.querySelector('.check').click();
  console.log('Q5Bv1 correct ->', c.querySelector('.feedback').className, '(expect good)');
  c.editor.val='\\frac{6+2\\sqrt{5}}{4}';
  c.querySelector('.check').click();
  console.log('Q5Bv1 (6+2√5)/4 unsimplified ->', c.querySelector('.feedback').className, '(expect bad)');

  console.log('ref details:', doc.querySelectorAll('#refpanel details.ref').length, '(expect 15)');
  console.log('SMOKE2 COMPLETE');
}, 60);

// Q3 check: the app's actual Q3v1 (index 2)
setTimeout(()=>{
  const cards = doc.querySelectorAll('.card');
  const c3 = cards[2]; c3._vi=0; c3._v=c3._ex.qs[0];
  // correct answer uses stacked fractions (as in app data)
  const ans = c3._v.answer;
  console.log('Q3v1 answer latex:', ans);
  c3.editor.val = ans;
  c3.querySelector('.check').click();
  console.log('Q3v1 correct ->', c3.querySelector('.feedback').className, '(expect good)');
  // a wrong option (partial)
  const wrong = c3._v.options[1].latex;
  c3.editor.val = wrong;
  c3.querySelector('.check').click();
  console.log('Q3v1 wrong -> opts shown:', c3.querySelector('.opts-wrap').classList.contains('show'), '(expect true)');
  console.log('Q3v1 diag:', /diselesaikan|pangkat/i.test(c3.querySelector('.diag').textContent), '(expect true)');
  // Q3v2 correct after advancing
  const before=c3._vi; c3.querySelector('.similar').click();
  c3.editor.val = c3._v.answer;
  c3.querySelector('.check').click();
  console.log('Q3v2 correct (variant', before,'->',c3._vi,') ->', c3.querySelector('.feedback').className, '(expect good)');
  console.log('Q3 CHECKS DONE');
}, 80);
