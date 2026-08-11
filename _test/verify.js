const { latexToMath, evl, equiv, randVars } = require('./core.js');

function denominatorsHaveSqrt(tex){
  function close(start){var d=0;for(var i=start;i<tex.length;i++){if(tex[i]==='{')d++;else if(tex[i]==='}'){d--;if(d===0)return i;}}return -1;}
  for(var i=0;i<tex.length;i++){
    if(tex.startsWith('\\frac',i)){var j=i+5;while(j<tex.length&&tex[j]!=='{')j++;var c1=close(j);if(c1<0)continue;var j2=c1+1;while(j2<tex.length&&tex[j2]!=='{')j2++;if(j2>=tex.length)continue;var c2=close(j2);if(/\\sqrt/.test(tex.slice(j2,c2+1)))return true;i=c2;}
  }
  return false;
}
function isSquarefree(n){for(var i=2;i*i<=n;i++){if(n%i===0){var c=0;while(n%i===0){n/=i;c++;}if(c>=2)return false;}}return true;}
function allRadSq(tex){var re=/\\sqrt\{([0-9]+)\}/g,m;while((m=re.exec(tex))){if(!isSquarefree(parseInt(m[1],10)))return false;}return true;}

// question -> answer equivalence + option sanity
function check(name, qLatex, answer, vars, wrongOpts, form){
  let v = vars ? randVars([vars,vars,vars,vars,vars]) : [{},{},{},{}];
  let ansOk;
  if(form==='radical') ansOk = equiv(qLatex, answer, [{},{}]) ;
  else if(form==='rationalize') ansOk = equiv(qLatex, answer, [{},{}]);
  else ansOk = equiv(qLatex, answer, v);
  // answer itself parses & the original question equals answer
  const baseEq = equiv(qLatex, answer, v);
  console.log((baseEq?'OK  ':'FAIL'), name, 'question==answer');

  // each wrong option must NOT equal answer, and must be distinct from others
  const all = [answer].concat(wrongOpts);
  for(let i=0;i<wrongOpts.length;i++){
    const w=wrongOpts[i];
    const eqToAns = equiv(w, answer, v);
    console.log('   wrong#%d %s  eqToAnswer=%s', i, (eqToAns?'BAD-equal':'ok-distinct'), eqToAns);
    // distinct among wrongs
  }
  // pair distinctness among all options
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
    if(equiv(all[i],all[j],v)){ console.log('   DUPLICATE between opt %d and %d: %s | %s', i,j,all[i],all[j]); }
  }
}

// Q1
const Q1=[
 {q:'\\frac{24 a^{3} b^{-2} c^{5}}{8 a^{-2} b c^{3}}', a:'3 a^{5} b^{-3} c^{2}', w:['3 a^{5} b^{3} c^{2}','24 a^{5} b^{-3} c^{2}','3 a^{1} b^{-3} c^{2}','3 a^{5} b^{-3} c^{8}']},
 {q:'\\frac{18 a^{5} b^{-1} c^{4}}{6 a^{-2} b^{2} c^{2}}', a:'3 a^{7} b^{-3} c^{2}', w:['3 a^{7} b^{3} c^{2}','18 a^{7} b^{-3} c^{2}','3 a^{3} b^{-3} c^{2}','3 a^{7} b^{-3} c^{6}']},
 {q:'\\frac{30 a^{2} b^{-3} c^{6}}{10 a^{-1} b c^{4}}', a:'3 a^{3} b^{-4} c^{2}', w:['3 a^{3} b^{4} c^{2}','30 a^{3} b^{-4} c^{2}','3 a^{1} b^{-4} c^{2}','3 a^{3} b^{-4} c^{10}']},
 {q:'\\frac{40 a^{4} b^{-2} c^{7}}{8 a b^{3} c^{5}}', a:'5 a^{3} b^{-5} c^{2}', w:['5 a^{3} b^{5} c^{2}','40 a^{3} b^{-5} c^{2}','5 a^{5} b^{-5} c^{2}','5 a^{3} b^{-5} c^{12}']},
];
console.log('==== Q1 ====');
Q1.forEach((x,i)=>check('Q1v'+(i+1), x.q, x.a, ['a','b','c'], x.w));

// Q2 numeric
console.log('==== Q2 ====');
check('Q2v1','\\frac{a^{3} b^{-2} c^{6}}{a b c d^{0}}','\\frac{25}{8}', null, ['25','\\frac{25}{136}','200','\\frac{1}{8}']);
check('Q2v2','\\frac{a^{4} b^{-1} c^{5}}{a^{2} b c^{3} d^{0}}','\\frac{9}{4}', null, ['9','\\frac{9}{52}','36','\\frac{1}{4}']);
check('Q2v3','\\frac{a^{5} b^{2} c^{3}}{a^{2} b^{4} c^{3} d^{0}}','\\frac{8}{9}', null, ['8','\\frac{8}{99}','72','\\frac{1}{9}']);
check('Q2v4','\\frac{a^{2} b^{3} c^{4}}{a b^{5} c^{2} d^{0}}','9', null, ['36','\\frac{9}{7}','144','\\frac{1}{4}']);

// Q3
console.log('==== Q3 ====');
check('Q3v1','\\left(\\frac{a^{1/3}}{b}\\right)^{3/5} \\times \\left(\\frac{a^{-7/5}}{b^{1/2}}\\right)^{-2}','a^{3} b^{2/5}', ['a','b'], ['a^{1/5} b^{-3/5}','a^{3} b^{3/5}','a^{-1/5} b^{-7/5}','a^{3} b']);
check('Q3v2','\\left(\\frac{a^{1/2}}{b}\\right)^{2/3} \\times \\left(\\frac{a^{-1/3}}{b^{1/2}}\\right)^{-3}','a^{4/3} b^{5/6}', ['a','b'], ['a^{1/3} b^{-2/3}','a^{4/3} b','a^{-1/2} b^{-7/6}','a^{4/3} b^{2}']);
check('Q3v3','\\left(\\frac{a^{2/3}}{b}\\right)^{3/4} \\times \\left(\\frac{a^{-1/4}}{b^{1/3}}\\right)^{-4}','a^{3/2} b^{7/12}', ['a','b'], ['a^{1/2} b^{-3/4}','a^{3/2} b','a^{-1/2} b^{-11/12}','a^{3/2} b^{2}']);

// Q4
console.log('==== Q4 ====');
check('Q4v1','\\sqrt{32}+\\sqrt{75}-\\sqrt{18}-7\\sqrt{3}','\\sqrt{2}-2\\sqrt{3}', null, ['\\sqrt{2}+12\\sqrt{3}','4\\sqrt{2}+5\\sqrt{3}-3\\sqrt{2}-7\\sqrt{3}','7\\sqrt{2}-2\\sqrt{3}','2\\sqrt{8}+5\\sqrt{3}-3\\sqrt{2}-7\\sqrt{3}'],'radical');
check('Q4v2','\\sqrt{50}+\\sqrt{27}-\\sqrt{8}-2\\sqrt{3}','3\\sqrt{2}+\\sqrt{3}', null, ['3\\sqrt{2}+5\\sqrt{3}','5\\sqrt{2}+3\\sqrt{3}-2\\sqrt{2}-2\\sqrt{3}','7\\sqrt{2}+\\sqrt{3}','5\\sqrt{2}+3\\sqrt{3}-4\\sqrt{2}-2\\sqrt{3}'],'radical');
check('Q4v3','\\sqrt{45}-\\sqrt{20}+\\sqrt{12}-3\\sqrt{3}','\\sqrt{5}-\\sqrt{3}', null, ['\\sqrt{5}+5\\sqrt{3}','3\\sqrt{5}-2\\sqrt{5}+2\\sqrt{3}-3\\sqrt{3}','5\\sqrt{5}-\\sqrt{3}','3\\sqrt{15}-\\sqrt{3}'],'radical');
check('Q4v4','\\sqrt{72}+\\sqrt{48}-\\sqrt{18}-\\sqrt{12}','3\\sqrt{2}+2\\sqrt{3}', null, ['3\\sqrt{2}+6\\sqrt{3}','6\\sqrt{2}+4\\sqrt{3}-3\\sqrt{2}-2\\sqrt{3}','9\\sqrt{2}+2\\sqrt{3}','2\\sqrt{18}+4\\sqrt{3}-3\\sqrt{2}-2\\sqrt{3}'],'radical');

// Q5A
console.log('==== Q5A ====');
check('Q5Av1','\\frac{5}{\\sqrt{2}}','\\frac{5\\sqrt{2}}{2}', null, ['5\\sqrt{2}','\\frac{5}{2}','\\frac{5\\sqrt{2}}{\\sqrt{2}}','\\frac{25}{2\\sqrt{2}}'],'rationalize');
check('Q5Av2','\\frac{7}{\\sqrt{3}}','\\frac{7\\sqrt{3}}{3}', null, ['7\\sqrt{3}','\\frac{7}{3}','\\frac{7\\sqrt{3}}{\\sqrt{3}}','\\frac{49}{3\\sqrt{3}}'],'rationalize');
check('Q5Av3','\\frac{6}{\\sqrt{5}}','\\frac{6\\sqrt{5}}{5}', null, ['6\\sqrt{5}','\\frac{6}{5}','\\frac{6\\sqrt{5}}{\\sqrt{5}}','\\frac{36}{5\\sqrt{5}}'],'rationalize');
check('Q5Av4','\\frac{4}{\\sqrt{2}}','2\\sqrt{2}', null, ['4\\sqrt{2}','2','\\frac{4\\sqrt{2}}{\\sqrt{2}}','\\frac{16}{2\\sqrt{2}}'],'rationalize');

// Q5B
console.log('==== Q5B ====');
check('Q5Bv1','\\frac{\\sqrt{6}+2}{\\sqrt{6}-2}','5+2\\sqrt{6}', null, ['10+4\\sqrt{6}','5+4\\sqrt{6}','5+2\\sqrt{3}','\\frac{10+4\\sqrt{6}}{2}'],'rationalize');
check('Q5Bv2','\\frac{\\sqrt{5}+1}{\\sqrt{5}-1}','\\frac{3}{2}+\\frac{\\sqrt{5}}{2}', null, ['6+2\\sqrt{5}','\\frac{3}{2}+\\sqrt{5}','\\frac{6+2\\sqrt{5}}{4}','3+\\sqrt{5}'],'rationalize');
check('Q5Bv3','\\frac{\\sqrt{7}+2}{\\sqrt{7}-2}','\\frac{11+4\\sqrt{7}}{3}', null, ['11+4\\sqrt{7}','\\frac{11}{3}+4\\sqrt{7}','\\frac{11+4\\sqrt{7}}{9}','\\frac{11+4\\sqrt{7}}{7}'],'rationalize');
check('Q5Bv4','\\frac{3+\\sqrt{2}}{3-\\sqrt{2}}','\\frac{11+6\\sqrt{2}}{7}', null, ['11+6\\sqrt{2}','\\frac{11}{7}+6\\sqrt{2}','\\frac{11+6\\sqrt{2}}{14}','\\frac{11+6\\sqrt{2}}{2}'],'rationalize');

console.log('done');
