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
let latexVal=''; let cleared=false;
function MQField(el){ this.el=el; this.mathquill=function(m,v){ if(m==='latex'){ if(v===undefined) return latexVal; latexVal=v; if(v==='') cleared=true; return; } if(m==='write'){ latexVal=String(v); } }; this.latex=function(v){ if(v===undefined) return latexVal; latexVal=v; if(v==='')cleared=true; }; this.cmd=function(){}; this.keystroke=function(){}; this.focus=function(){}; }
window.MathQuill = { getInterface: ()=>({ MathField:(el)=>{ return new MQField(el); } }) };
window.jQuery = window.$ = function(){ return { on:()=>{}, mathquill:()=>({ mathquill:(m)=> m==='latex' ? '' : undefined }) }; };
window.$.fn = {};
const appJs = fs.readFileSync('/home/user/_test/app.js','utf8');
window.eval(appJs);
doc.dispatchEvent(new window.Event('DOMContentLoaded', {bubbles:true}));

setTimeout(()=>{
  const cards = doc.querySelectorAll('.card');
  console.log('cards:', cards.length, '(expect 6)');

  // reset clears editor
  const c1=cards[0]; c1._vi=0; c1._v=c1._ex.qs[0];
  latexVal='3 a^2 b^-3 c^4';
  c1.querySelector('.reset').click();
  console.log('reset clears editor (latex empty):', latexVal==='', '(expect true)');

  // check still works
  c1.editor.mathquill('latex', c1._v.answer);
  c1.querySelector('.check').click();
  console.log('Q1 correct after reset check:', c1.querySelector('.feedback').className, '(expect good)');

  // hint for Q1 should NOT contain the final answer text like 'Gabungkan hasilnya' or the exact answer
  c1._vi=0; c1._v=c1._ex.qs[0];
  c1.querySelector('.hintbtn').click();
  const d1=c1.querySelector('.diag').textContent;
  console.log('Q1 hint no "Gabungkan hasilnya":', !/Gabungkan hasilnya/.test(d1), '(expect true)');
  console.log('Q1 hint still has method (Bagilah koefisiennya):', /Bagilah koefisiennya/.test(d1), '(expect true)');

  // Q2 hint: no 'Masukkan nilai' / 'Hasil sederhana' answer
  const c2=cards[1]; c2._vi=0; c2._v=c2._ex.qs[0];
  c2.querySelector('.hintbtn').click();
  const d2=c2.querySelector('.diag').textContent;
  console.log('Q2 hint no answer (no Masukkan nilai/Hasil sederhana):', !/Masukkan nilai|Hasil sederhana/.test(d2), '(expect true)');
  console.log('Q2 hint has per-basis method:', /basis dulu/.test(d2)||/a\^4/.test(d2), '(expect true)');

  // Q4 hint: no 'Jawaban'
  const c4=cards[3]; c4._vi=0; c4._v=c4._ex.qs[0];
  c4.querySelector('.hintbtn').click();
  const d4=c4.querySelector('.diag').textContent;
  console.log('Q4 hint no "Jawaban":', !/Jawaban/.test(d4), '(expect true)');
  console.log('Q4 hint has method (Sederhanakan tiap akar):', /Sederhanakan tiap akar/.test(d4), '(expect true)');

  // Q5A hint: no full computation answer
  const c5a=cards[4]; c5a._vi=0; c5a._v=c5a._ex.qs[0];
  c5a.querySelector('.hintbtn').click();
  const d5a=c5a.querySelector('.diag').textContent;
  console.log('Q5A hint has method (Kalikan dengan):', /Kalikan dengan/.test(d5a), '(expect true)');

  // Q5B hint: no 'Hasil:'
  const c5b=cards[5]; c5b._vi=0; c5b._v=c5b._ex.qs[0];
  c5b.querySelector('.hintbtn').click();
  const d5b=c5b.querySelector('.diag').textContent;
  console.log('Q5B hint no "Hasil:" line:', !/Hasil:/.test(d5b), '(expect true)');
  console.log('Q5B hint has method (Kalikan dengan bentuk sekawan):', /sekawan/.test(d5b), '(expect true)');

  console.log('SMOKE4 COMPLETE');
}, 60);
