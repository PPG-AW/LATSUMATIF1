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
let typedLast=''; let cmdLast=''; let kbStroke='';
function MQField(el){ this.el=el; this.val=''; this.mathquill=function(m){ if(m==='latex') return this.val; if(m==='write'){ this.val=String(arguments[1]); } }; this.typedText=function(s){ typedLast=s; }; this.cmd=function(s){ cmdLast=s; }; this.keystroke=function(s){ kbStroke=s; }; this.focus=function(){}; }
window.MathQuill = { getInterface: ()=>({ MathField:(el)=>{ return new MQField(el); } }) };
window.jQuery = window.$ = function(){ return { on:()=>{}, mathquill:()=>({ mathquill:(m)=> m==='latex' ? '' : undefined }) }; };
window.$.fn = {};

const appJs = fs.readFileSync('/home/user/_test/app.js','utf8');
window.eval(appJs);
doc.dispatchEvent(new window.Event('DOMContentLoaded', {bubbles:true}));

setTimeout(()=>{
  const cards = doc.querySelectorAll('.card');
  console.log('cards rendered:', cards.length, '(expect 6)');
  console.log('kbd buttons per card:', doc.querySelector('.card .kbd').children.length, '(expect 7)');

  // Keyboard: click each button, ensure typedText called with expected command
  const first = cards[0];
  const kbdBtns = first.querySelector('.kbd').children;
  const cmds = ['^','\\frac','\\sqrt','\\times','(',')'];
  let kbdOk=true;
  for (let i=0;i<kbdBtns.length;i++){
    cmdLast=''; kbStroke='';
    kbdBtns[i].click();
    if (i<cmds.length){ if (cmdLast!==cmds[i]){ kbdOk=false; console.log('   kbd btn',i,'expected cmd',cmds[i],'got',JSON.stringify(cmdLast)); } }
    else { if (kbStroke!=='Backspace'){ kbdOk=false; console.log('   kbd backspace not keystroke, got',JSON.stringify(kbStroke)); } }
  }
  console.log('keyboard uses cmd()/keystroke() templates:', kbdOk, '(expect true)');

  // Q4 correct forms accepted (new coefficient variants)
  const q4 = cards[3];
  const Q4 = window.eval('Q4');
  let q4ok=true;
  Q4.forEach((v,i)=>{
    q4._vi=i; q4._v=v;
    q4.editor.val = v.answer;
    q4.querySelector('.check').click();
    const cls = q4.querySelector('.feedback').className;
    if (cls.indexOf('good')<0){ q4ok=false; console.log('   Q4v'+(i+1),'correct NOT accepted:', cls, v.answer); }
    // wrong option 1 (uncombined) must be rejected
    q4.editor.val = v.options[1].latex;
    q4.querySelector('.check').click();
    const cls2 = q4.querySelector('.feedback').className;
    if (cls2.indexOf('bad')<0){ q4ok=false; console.log('   Q4v'+(i+1),'wrong opt1 ACCEPTED:', cls2, v.options[1].latex); }
  });
  console.log('Q4 all variants: correct accepted & wrong rejected:', q4ok, '(expect true)');

  // Hint: click Petunjuk, ensure hint list present and mentions math (rendered via \(...\))
  q4._vi=0; q4._v=Q4[0];
  q4.querySelector('.hintbtn').click();
  const hintList = q4.querySelector('.hintlist');
  console.log('Q4 hint list present:', !!hintList, '(expect true)');
  console.log('Q4 hint items:', hintList ? hintList.children.length : 0, '(expect 3+)');

  // check Q1 correct + option diag still works, and hint has math delimiters
  let c1=cards[0]; c1._vi=0; c1._v=c1._ex.qs[0];
  c1.editor.val=c1._v.answer; c1.querySelector('.check').click();
  console.log('Q1 correct ->', c1.querySelector('.feedback').className, '(expect good)');
  c1.querySelector('.hintbtn').click();
  const d1=c1.querySelector('.diag').textContent;
  console.log('Q1 hint has langkah text:', /langkah/i.test(d1), '(expect true)');

  // Q5B hint has math
  let c5=cards[5]; c5._vi=0; c5._v=c5._ex.qs[0];
  c5.querySelector('.hintbtn').click();
  const d5=c5.querySelector('.diag').textContent;
  console.log('Q5B hint has sekawan text:', /sekawan/i.test(d5), '(expect true)');

  console.log('SMOKE3 COMPLETE');
}, 60);
