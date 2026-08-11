const { latexToMath, evl, equiv, randVars } = require('./core.js');

function isSquarefree(n){for(var i=2;i*i<=n;i++){if(n%i===0){var c=0;while(n%i===0){n/=i;c++;}if(c>=2)return false;}}return true;}
function allRadicandsSquarefree(tex){var re=/\\sqrt\{([0-9]+)\}/g,m;while((m=re.exec(tex))){if(!isSquarefree(parseInt(m[1],10)))return false;}return true;}
function radicalSimplest(tex){
  if(!allRadicandsSquarefree(tex)) return false;
  var re=/\\sqrt\{([0-9]+)\}/g,m,cnt={},n=0;
  while((m=re.exec(tex))){cnt[m[1]]=(cnt[m[1]]||0)+1;n++;}
  return n===Object.keys(cnt).length;
}
function closeBrace(tex,start){var d=0;for(var i=start;i<tex.length;i++){if(tex[i]==='{')d++;else if(tex[i]==='}'){d--;if(d===0)return i;}}return -1;}
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t;}return a;}
function collectInts(numStr){
  var out=[];
  var re=/([0-9]*)\\sqrt\{([0-9]+)\}/g,m;
  while((m=re.exec(numStr))){ out.push(parseInt(m[1]||'1',10)); }
  var bl=numStr.replace(/\\sqrt\{[0-9]+\}/g,'\u00a7');
  var re2=/[0-9]+/g;
  while((m=re2.exec(bl))){ out.push(parseInt(m[0],10)); }
  return out;
}
function fracReduced(tex){
  if(tex.indexOf('\\frac')<0) return true;
  var i=tex.indexOf('\\frac');
  while(i>=0){
    var j=i+5; while(j<tex.length && tex[j]!=='{') j++;
    var c1=closeBrace(tex,j); if(c1<0) break;
    var j2=c1+1; while(j2<tex.length && tex[j2]!=='{') j2++;
    var c2=closeBrace(tex,j2); if(c2<0) break;
    var num=tex.slice(j+1,c1), den=tex.slice(j2+1,c2);
    var dv=parseInt(den,10);
    if(isNaN(dv) || String(dv)!==den.trim()){ i=tex.indexOf('\\frac',c2); continue; }
    if(!collectInts(num).every(function(c){return gcd(dv,c)===1;})) return false;
    i=tex.indexOf('\\frac',c2);
  }
  return true;
}
function denominatorsHaveSqrt(tex){
  function close(start){var d=0;for(var i=start;i<tex.length;i++){if(tex[i]==='{')d++;else if(tex[i]==='}'){d--;if(d===0)return i;}}return -1;}
  for(var i=0;i<tex.length;i++){
    if(tex.startsWith('\\frac',i)){var j=i+5;while(j<tex.length&&tex[j]!=='{')j++;var c1=close(j);if(c1<0)continue;var j2=c1+1;while(j2<tex.length&&tex[j2]!=='{')j2++;if(j2>=tex.length)continue;var c2=close(j2);if(/\\sqrt/.test(tex.slice(j2,c2+1)))return true;i=c2;}
  }
  return false;
}

function checkAnswer(v,s){
  if(v.form==='radical') return equiv(s,v.answer,[{},{}]) && radicalSimplest(s);
  if(v.form==='rationalize') return equiv(s,v.answer,[{},{}]) && !denominatorsHaveSqrt(s) && fracReduced(s);
  if(v.vars) return equiv(s,v.answer,randVars([v.vars,v.vars,v.vars,v.vars,v.vars]));
  return equiv(s,v.answer,[{},{},{},{}]);
}

// verify: correct answer must be ACCEPTED; every wrong option must be REJECTED
function verifyGroup(name, items, form){
  console.log('==== '+name+' ====');
  items.forEach((x,i)=>{
    const v={answer:x.a, form:form, vars:x.vars||null};
    const acc=checkAnswer(v,x.a);
    console.log((acc?'OK  ':'FAIL'), name+'v'+(i+1), 'correct ACCEPTED:', acc);
    x.w.forEach((o,j)=>{
      const rej=!checkAnswer(v,o);
      if(!rej) console.log('   FAIL wrong %d ACCEPTED: %s', j, o);
    });
  });
}

verifyGroup('Q4',[
 {a:'-2\\sqrt{3}', w:['2\\sqrt{3}','3\\sqrt{3}+2\\sqrt{3}-5\\sqrt{3}-2\\sqrt{3}','-8\\sqrt{3}','\\sqrt{27}+\\sqrt{12}-5\\sqrt{3}-2\\sqrt{3}']},
 {a:'3\\sqrt{2}+\\sqrt{3}', w:['3\\sqrt{2}+5\\sqrt{3}','5\\sqrt{2}+3\\sqrt{3}-2\\sqrt{2}-2\\sqrt{3}','7\\sqrt{2}+\\sqrt{3}','5\\sqrt{2}+3\\sqrt{3}-4\\sqrt{2}-2\\sqrt{3}']},
 {a:'\\sqrt{5}-\\sqrt{3}', w:['\\sqrt{5}+5\\sqrt{3}','3\\sqrt{5}-2\\sqrt{5}+2\\sqrt{3}-3\\sqrt{3}','5\\sqrt{5}-\\sqrt{3}','3\\sqrt{15}-\\sqrt{3}']},
 {a:'3\\sqrt{2}+2\\sqrt{3}', w:['3\\sqrt{2}+6\\sqrt{3}','6\\sqrt{2}+4\\sqrt{3}-3\\sqrt{2}-2\\sqrt{3}','9\\sqrt{2}+2\\sqrt{3}','2\\sqrt{18}+4\\sqrt{3}-3\\sqrt{2}-2\\sqrt{3}']}
],'radical');

verifyGroup('Q5A',[
 {a:'\\frac{7\\sqrt{3}}{3}', w:['7\\sqrt{3}','\\frac{7}{3}','\\frac{7\\sqrt{3}}{\\sqrt{3}}','\\frac{49}{3\\sqrt{3}}']},
 {a:'\\frac{6\\sqrt{5}}{5}', w:['6\\sqrt{5}','\\frac{6}{5}','\\frac{6\\sqrt{5}}{\\sqrt{5}}','\\frac{36}{5\\sqrt{5}}']},
 {a:'4\\sqrt{2}', w:['8\\sqrt{2}','4','\\frac{8\\sqrt{2}}{\\sqrt{2}}','\\frac{64}{2\\sqrt{2}}']},
 {a:'\\frac{3\\sqrt{6}}{2}', w:['9\\sqrt{6}','\\frac{9}{6}','\\frac{9\\sqrt{6}}{6}','\\frac{9\\sqrt{6}}{3}']}
],'rationalize');

verifyGroup('Q5B',[
 {a:'\\frac{3}{2}+\\frac{\\sqrt{5}}{2}', w:['6+2\\sqrt{5}','\\frac{3}{2}+\\sqrt{5}','\\frac{6+2\\sqrt{5}}{4}','3+\\sqrt{5}']},
 {a:'\\frac{11+4\\sqrt{7}}{3}', w:['11+4\\sqrt{7}','\\frac{11}{3}+4\\sqrt{7}','\\frac{11+4\\sqrt{7}}{9}','\\frac{11+4\\sqrt{7}}{7}']},
 {a:'\\frac{11+6\\sqrt{2}}{7}', w:['11+6\\sqrt{2}','\\frac{11}{7}+6\\sqrt{2}','\\frac{11+6\\sqrt{2}}{14}','\\frac{11+6\\sqrt{2}}{2}']},
 {a:'2+\\sqrt{3}', w:['4+2\\sqrt{3}','2+2\\sqrt{3}','\\frac{4+2\\sqrt{3}}{2}','4+\\sqrt{3}']}
],'rationalize');

// Also confirm the unsimplified-equal wrong options that are options ARE correctly rejected
console.log('\nSpecific checks:');
console.log('Q5A 9√6/6 rejected:', checkAnswer({form:'rationalize',answer:'\\frac{3\\sqrt{6}}{2}'},'\\frac{9\\sqrt{6}}{6}'), '(expect false)');
console.log('Q5B (6+2√5)/4 rejected:', checkAnswer({form:'rationalize',answer:'\\frac{3}{2}+\\frac{\\sqrt{5}}{2}'},'\\frac{6+2\\sqrt{5}}{4}'), '(expect false)');
console.log('Q5B (10+4√6)/2 rejected for Q5Bv1 (answer 5+2√6):', checkAnswer({form:'rationalize',answer:'5+2\\sqrt{6}'},'\\frac{10+4\\sqrt{6}}{2}'), '(expect false)');
console.log('Q5Bv1 correct 5+2√6 accepted:', checkAnswer({form:'rationalize',answer:'5+2\\sqrt{6}'},'5+2\\sqrt{6}'), '(expect true)');
console.log('Q4 uncombined accepted?', checkAnswer({form:'radical',answer:'-2\\sqrt{3}'},'3\\sqrt{3}+2\\sqrt{3}-5\\sqrt{3}-2\\sqrt{3}'), '(expect false)');
