const { latexToMath, evl, equiv, randVars } = require('./core.js');

// Q1: symbolic. question should equal answer for each variant; wrong options distinct.
const Q1=[
 {q:'\\frac{36 a^{4} b^{-1} c^{7}}{6 a^{2} b^{2} c^{3}}', a:'6 a^{2} b^{-3} c^{4}', w:['6 a^{2} b^{3} c^{4}','36 a^{2} b^{-3} c^{4}','6 a^{6} b^{-3} c^{4}','6 a^{2} b^{-3} c^{10}']},
 {q:'\\frac{48 a^{5} b^{-2} c^{6}}{12 a^{-1} b^{3} c^{2}}', a:'4 a^{6} b^{-5} c^{4}', w:['4 a^{6} b^{5} c^{4}','48 a^{6} b^{-5} c^{4}','4 a^{4} b^{-5} c^{4}','4 a^{6} b^{-5} c^{8}']},
 {q:'\\frac{27 a^{3} b^{2} c^{5}}{9 a b^{-1} c^{2}}', a:'3 a^{2} b^{3} c^{3}', w:['3 a^{2} b^{-3} c^{3}','27 a^{2} b^{3} c^{3}','3 a^{4} b^{3} c^{3}','3 a^{2} b^{3} c^{7}']},
 {q:'\\frac{20 a^{6} b^{-3} c^{4}}{5 a^{-2} b^{2} c^{1}}', a:'4 a^{8} b^{-5} c^{3}', w:['4 a^{8} b^{5} c^{3}','20 a^{8} b^{-5} c^{3}','4 a^{4} b^{-5} c^{3}','4 a^{8} b^{-5} c^{5}']},
];
console.log('==== Q1 ====');
Q1.forEach((x,i)=>{
  const v=randVars([['a','b','c'],['a','b','c'],['a','b','c']]);
  console.log((equiv(x.q,x.a,v)?'OK  ':'FAIL'),'Q1v'+(i+1),'question==answer');
  [x.a].concat(x.w).forEach((o,j)=>{ [x.a].concat(x.w).forEach((p,k)=>{ if(j<k && equiv(o,p,v)) console.log('   DUP',j,k,o,'|',p); }); });
  x.w.forEach((o,j)=>{ if(equiv(o,x.a,v)) console.log('   WRONG %d equals answer', j); });
});

// Q2: numeric. Each variant has known numeric value; test via substitution.
const Q2=[
 {a:3,b:2,c:1,d:7, answer:'\\frac{9}{4}', w:['9','\\frac{9}{28}','36','\\frac{1}{4}']},
 {a:4,b:3,c:1,d:5, answer:'\\frac{16}{9}', w:['16','\\frac{16}{45}','144','\\frac{1}{9}']},
 {a:2,b:2,c:3,d:13, answer:'1', w:['8','\\frac{1}{13}','64','\\frac{1}{8}']},
 {a:3,b:2,c:5,d:11, answer:'\\frac{75}{4}', w:['75','\\frac{75}{44}','300','\\frac{1}{4}']},
];
// question latex template
const Q2Q=['\\frac{a^{4} b^{3} c^{2}}{a^{2} b^{5} c d^{0}}','\\frac{a^{3} b^{2} c^{4}}{a b^{4} c^{2} d^{0}}','\\frac{a^{5} b^{3} c}{a^{2} b^{6} c d^{0}}','\\frac{a^{2} b^{4} c^{3}}{a b^{6} c d^{0}}'];
console.log('==== Q2 ====');
Q2.forEach((x,i)=>{
  const sub={a:x.a,b:x.b,c:x.c,d:x.d};
  const qv=evl(latexToMath(Q2Q[i]),sub);
  const av=evl(latexToMath(x.answer),{});
  console.log((Math.abs(qv-av)<1e-9?'OK  ':'FAIL'),'Q2v'+(i+1),'question value',qv,'answer value',av);
  x.w.forEach((o,j)=>{ const wv=evl(latexToMath(o),{}); if(Math.abs(wv-av)<1e-9) console.log('   WRONG %d equals answer', j); if(j<3){} });
  // distinctness among wrongs
  for(let j=0;j<x.w.length;j++)for(let k=j+1;k<x.w.length;k++){ if(Math.abs(evl(latexToMath(x.w[j]),{})-evl(latexToMath(x.w[k]),{}))<1e-9) console.log('   DUP wrong',j,k); }
});

// Q3 symbolic
const Q3=[
 {q:'\\left(\\frac{a^{1/2}}{b}\\right)^{2/3} \\times \\left(\\frac{a^{-1/3}}{b^{1/2}}\\right)^{-3}', a:'a^{4/3} b^{5/6}', w:['a^{1/3} b^{-2/3}','a^{4/3} b','a^{-1/2} b^{-7/6}','a^{4/3} b^{2}']},
 {q:'\\left(\\frac{a^{2/3}}{b}\\right)^{3/4} \\times \\left(\\frac{a^{-1/4}}{b^{1/3}}\\right)^{-4}', a:'a^{3/2} b^{7/12}', w:['a^{1/2} b^{-3/4}','a^{3/2} b','a^{-1/2} b^{-11/12}','a^{3/2} b^{2}']},
 {q:'\\left(\\frac{a^{3/5}}{b}\\right)^{5/6} \\times \\left(\\frac{a^{-2/3}}{b^{1/2}}\\right)^{-3}', a:'a^{5/2} b^{2/3}', w:['a^{1/2} b^{-5/6}','a^{5/2} b^{3}','a^{-1} b^{-7/3}','a^{5/2} b^{2}']},
 {q:'\\left(\\frac{a^{1/4}}{b}\\right)^{4/5} \\times \\left(\\frac{a^{-1/5}}{b^{1/2}}\\right)^{-2}', a:'a^{3/5} b^{1/5}', w:['a^{1/5} b^{-4/5}','a^{3/5} b^{1}','a^{-1/5} b^{-4/5}','a^{3/5} b^{2}']},
];
console.log('==== Q3 ====');
Q3.forEach((x,i)=>{
  const v=randVars([['a','b'],['a','b'],['a','b']]);
  console.log((equiv(x.q,x.a,v)?'OK  ':'FAIL'),'Q3v'+(i+1));
  [x.a].concat(x.w).forEach((o,j)=>{ [x.a].concat(x.w).forEach((p,k)=>{ if(j<k && equiv(o,p,v)) console.log('   DUP',j,k,o,'|',p); }); });
  x.w.forEach((o,j)=>{ if(equiv(o,x.a,v)) console.log('   WRONG %d equals answer', j); });
});

// Q4 radical
const Q4=[
 {q:'\\sqrt{27}+\\sqrt{12}-\\sqrt{75}-2\\sqrt{3}', a:'-2\\sqrt{3}', w:['2\\sqrt{3}','3\\sqrt{3}+2\\sqrt{3}-5\\sqrt{3}-2\\sqrt{3}','-8\\sqrt{3}','\\sqrt{27}+\\sqrt{12}-5\\sqrt{3}-2\\sqrt{3}']},
 {q:'\\sqrt{50}+\\sqrt{27}-\\sqrt{8}-2\\sqrt{3}', a:'3\\sqrt{2}+\\sqrt{3}', w:['3\\sqrt{2}+5\\sqrt{3}','5\\sqrt{2}+3\\sqrt{3}-2\\sqrt{2}-2\\sqrt{3}','7\\sqrt{2}+\\sqrt{3}','5\\sqrt{2}+3\\sqrt{3}-4\\sqrt{2}-2\\sqrt{3}']},
 {q:'\\sqrt{45}-\\sqrt{20}+\\sqrt{12}-3\\sqrt{3}', a:'\\sqrt{5}-\\sqrt{3}', w:['\\sqrt{5}+5\\sqrt{3}','3\\sqrt{5}-2\\sqrt{5}+2\\sqrt{3}-3\\sqrt{3}','5\\sqrt{5}-\\sqrt{3}','3\\sqrt{15}-\\sqrt{3}']},
 {q:'\\sqrt{72}+\\sqrt{48}-\\sqrt{18}-\\sqrt{12}', a:'3\\sqrt{2}+2\\sqrt{3}', w:['3\\sqrt{2}+6\\sqrt{3}','6\\sqrt{2}+4\\sqrt{3}-3\\sqrt{2}-2\\sqrt{3}','9\\sqrt{2}+2\\sqrt{3}','2\\sqrt{18}+4\\sqrt{3}-3\\sqrt{2}-2\\sqrt{3}']},
];
console.log('==== Q4 ====');
Q4.forEach((x,i)=>{
  const v=[{}];
  console.log((equiv(x.q,x.a,v)?'OK  ':'FAIL'),'Q4v'+(i+1));
  [x.a].concat(x.w).forEach((o,j)=>{ [x.a].concat(x.w).forEach((p,k)=>{ if(j<k && equiv(o,p,v)) console.log('   DUP',j,k,o,'|',p); }); });
});

// Q5A
const Q5A=[
 {q:'\\frac{7}{\\sqrt{3}}', a:'\\frac{7\\sqrt{3}}{3}', w:['7\\sqrt{3}','\\frac{7}{3}','\\frac{7\\sqrt{3}}{\\sqrt{3}}','\\frac{49}{3\\sqrt{3}}']},
 {q:'\\frac{6}{\\sqrt{5}}', a:'\\frac{6\\sqrt{5}}{5}', w:['6\\sqrt{5}','\\frac{6}{5}','\\frac{6\\sqrt{5}}{\\sqrt{5}}','\\frac{36}{5\\sqrt{5}}']},
 {q:'\\frac{8}{\\sqrt{2}}', a:'4\\sqrt{2}', w:['8\\sqrt{2}','4','\\frac{8\\sqrt{2}}{\\sqrt{2}}','\\frac{64}{2\\sqrt{2}}']},
 {q:'\\frac{9}{\\sqrt{6}}', a:'\\frac{3\\sqrt{6}}{2}', w:['9\\sqrt{6}','\\frac{9}{6}','\\frac{9\\sqrt{6}}{\\sqrt{6}}','\\frac{9\\sqrt{6}}{6}']},
];
console.log('==== Q5A ====');
Q5A.forEach((x,i)=>{
  const v=[{}];
  console.log((equiv(x.q,x.a,v)?'OK  ':'FAIL'),'Q5Av'+(i+1));
  [x.a].concat(x.w).forEach((o,j)=>{ [x.a].concat(x.w).forEach((p,k)=>{ if(j<k && equiv(o,p,v)) console.log('   DUP',j,k,o,'|',p); }); });
  x.w.forEach((o,j)=>{ if(equiv(o,x.a,v)) console.log('   WRONG %d equals answer',j); });
});

// Q5B
const Q5B=[
 {q:'\\frac{\\sqrt{5}+1}{\\sqrt{5}-1}', a:'\\frac{3}{2}+\\frac{\\sqrt{5}}{2}', w:['6+2\\sqrt{5}','\\frac{3}{2}+\\sqrt{5}','\\frac{6+2\\sqrt{5}}{4}','3+\\sqrt{5}']},
 {q:'\\frac{\\sqrt{7}+2}{\\sqrt{7}-2}', a:'\\frac{11+4\\sqrt{7}}{3}', w:['11+4\\sqrt{7}','\\frac{11}{3}+4\\sqrt{7}','\\frac{11+4\\sqrt{7}}{9}','\\frac{11+4\\sqrt{7}}{7}']},
 {q:'\\frac{3+\\sqrt{2}}{3-\\sqrt{2}}', a:'\\frac{11+6\\sqrt{2}}{7}', w:['11+6\\sqrt{2}','\\frac{11}{7}+6\\sqrt{2}','\\frac{11+6\\sqrt{2}}{14}','\\frac{11+6\\sqrt{2}}{2}']},
 {q:'\\frac{\\sqrt{3}+1}{\\sqrt{3}-1}', a:'2+\\sqrt{3}', w:['4+2\\sqrt{3}','2+2\\sqrt{3}','\\frac{4+2\\sqrt{3}}{2}','4+\\sqrt{3}']},
];
console.log('==== Q5B ====');
Q5B.forEach((x,i)=>{
  const v=[{}];
  console.log((equiv(x.q,x.a,v)?'OK  ':'FAIL'),'Q5Bv'+(i+1));
  [x.a].concat(x.w).forEach((o,j)=>{ [x.a].concat(x.w).forEach((p,k)=>{ if(j<k && equiv(o,p,v)) console.log('   DUP',j,k,o,'|',p); }); });
  x.w.forEach((o,j)=>{ if(equiv(o,x.a,v)) console.log('   WRONG %d equals answer',j); });
});

console.log('done');
