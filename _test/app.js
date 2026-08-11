
/* ============================================================
   LAPIS 1 : Pengecekan matematika (konversi LaTeX -> evaluasi)
   ============================================================ */
var MQ = (typeof MathQuill !== 'undefined') ? MathQuill.getInterface(2) : null;

function latexToMath(s){
  s = String(s||'').replace(/\{,\}/g,'.').replace(/(\d),(\d)/g,'$1.$2').replace(/\\,/g,' ');
  var i=0,len=s.length;
  function parseArg(){
    if(i<len && s[i]==='{'){i++;var inner='';while(i<len&&s[i]!=='}'){inner+=parsePrimary();}if(i<len)i++;return inner;}
    return parsePrimary();
  }
  function parsePrimary(){
    if(i>=len)return '';
    var c=s[i];
    if(c==='\\'){
      i++;var cmd='';
      while(i<len&&/[a-zA-Z]/.test(s[i])){cmd+=s[i];i++;}
      switch(cmd){
        case 'frac':case 'dfrac':case 'tfrac':case 'cfrac':{var n=parseArg(),d=parseArg();return '('+n+')/('+d+')';}
        case 'sqrt':{var a=parseArg();return 'sqrt('+a+')';}
        case 'cdot':case 'times':case 'cdotp':case 'ast':case 'centerdot':return '*';
        case 'left':case 'right':case 'middle':case 'big':case 'Big':case 'bigl':case 'bigr':case 'Bigl':case 'Bigr':case 'biggl':case 'biggr':case 'Biggl':case 'Biggr':return '';
        case 'quad':case 'qquad':case 'space':return ' ';
        case 'text':case 'mathrm':case 'operatorname':{return parseArg();}
        case 'pi':return 'pi';
        default:return '';
      }
    }else if(c==='^'){i++;var e=parseArg();return '^('+e+')';}
    else if(c==='_'){i++;parseArg();return '';}
    else if(c==='{'){i++;var inner='';while(i<len&&s[i]!=='}'){inner+=parsePrimary();}if(i<len)i++;return '('+inner+')';}
    else if(c===' '||c==='\u00a0'){i++;return '';}
    else{i++;return c;}
  }
  var out='';
  while(i<len)out+=parsePrimary();
  return insertMult(out);
}
function insertMult(expr){
  expr = expr.replace(/sqrt\(/g,'\u00a7(');
  var toks=[];
  for(var k=0;k<expr.length;){
    var ch=expr[k];
    if(/[0-9.]/.test(ch)){var j=k;while(j<expr.length&&/[0-9.]/.test(expr[j]))j++;toks.push({t:'num',v:expr.slice(k,j)});k=j;}
    else if(/[a-zA-Z]/.test(ch)){toks.push({t:'id',v:ch});k++;}
    else if(ch==='('){toks.push({t:'open',v:'('});k++;}
    else if(ch===')'){toks.push({t:'close',v:')'});k++;}
    else if(ch==='\u00a7'){toks.push({t:'func',v:'\u00a7'});k++;}
    else{toks.push({t:'op',v:ch});k++;}
  }
  var out='',prev='';
  function P(t){return t==='num'||t==='id'||t==='close';}
  for(var n=0;n<toks.length;n++){
    var tk=toks[n],need=false;
    if(prev!==''&&P(prev)&&(tk.t==='num'||tk.t==='id'||tk.t==='open'||tk.t==='func'))need=true;
    if(need)out+='*';
    out+=(tk.t==='func')?'sqrt':tk.v;
    prev=tk.t;
  }
  return out;
}
function evl(e,vars){try{var r=math.evaluate(e,vars||{});if(r&&typeof r==='object'&&r.re!==undefined)return r.re;return r;}catch(e){return null;}}
function closeNum(a,b){if(a==null||b==null)return false;return Math.abs(a-b)<1e-6*Math.max(1,Math.abs(a),Math.abs(b));}
function randVars(list){return list.map(function(v){var o={};for(var i=0;i<v.length;i++)o[v[i]]=0.7+Math.random()*3.6;return o;});}
function equiv(A,B,pts){
  var a=latexToMath(A),b=latexToMath(B);
  for(var i=0;i<pts.length;i++){var x=evl(a,pts[i]),y=evl(b,pts[i]);if(!closeNum(x,y))return false;}
  return true;
}
function denominatorsHaveSqrt(tex){
  function close(start){var d=0;for(var i=start;i<tex.length;i++){if(tex[i]==='{')d++;else if(tex[i]==='}'){d--;if(d===0)return i;}}return -1;}
  for(var i=0;i<tex.length;i++){
    if(tex.startsWith('\\frac',i)){
      var j=i+5;while(j<tex.length&&tex[j]!=='{')j++;var c1=close(j);if(c1<0)continue;
      var j2=c1+1;while(j2<tex.length&&tex[j2]!=='{')j2++;if(j2>=tex.length)continue;var c2=close(j2);
      if(/\\sqrt/.test(tex.slice(j2,c2+1)))return true;
      i=c2;
    }
  }
  return false;
}
function isSquarefree(n){for(var i=2;i*i<=n;i++){if(n%i===0){var c=0;while(n%i===0){n/=i;c++;}if(c>=2)return false;}}return true;}
function allRadicandsSquarefree(tex){var re=/\\sqrt\{([0-9]+)\}/g,m;while((m=re.exec(tex))){if(!isSquarefree(parseInt(m[1],10)))return false;}return true;}
// radical answer is simplest: every radicand squarefree AND each distinct radicand appears exactly once (like terms combined)
function radicalSimplest(tex){
  if(!allRadicandsSquarefree(tex)) return false;
  var re=/\\sqrt\{([0-9]+)\}/g,m,cnt={},n=0;
  while((m=re.exec(tex))){cnt[m[1]]=(cnt[m[1]]||0)+1;n++;}
  var distinct=Object.keys(cnt).length;
  return n===distinct;
}
function closeBrace(tex,start){var d=0;for(var i=start;i<tex.length;i++){if(tex[i]==='{')d++;else if(tex[i]==='}'){d--;if(d===0)return i;}}return -1;}
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t;}return a;}
function collectInts(numStr){
  var out=[],bl=numStr.replace(/\\sqrt\{[0-9]+\}/g,'\u00a7'); // blank out sqrt nodes
  // coefficients attached to sqrt
  var re=/([0-9]*)\\sqrt\{([0-9]+)\}/g,m;
  while((m=re.exec(numStr))){ out.push(parseInt(m[1]||'1',10)); }
  // standalone integers
  var re2=/[0-9]+/g;
  while((m=re2.exec(bl))){ out.push(parseInt(m[0],10)); }
  return out;
}
// rationalize answer: fraction (if any) must be fully reduced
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
    if(isNaN(dv) || String(dv)!==den.trim()){ i=tex.indexOf('\\frac',c2); continue; } // non-integer denom, skip check
    var ok=collectInts(num).every(function(c){return gcd(dv,c)===1;});
    if(!ok) return false;
    i=tex.indexOf('\\frac',c2);
  }
  return true;
}

/* ============================================================
   LAPIS 2 : Bank materi (konsep untuk didalami)
   ============================================================ */
var CONCEPTS = {
  mult:{title:'Perkalian Bilangan Berpangkat',formula:'a^m \\times a^n = a^{m+n}',
    desc:'Jika dua bilangan berpangkat dengan basis yang sama dikalikan, pangkatnya dijumlahkan, basisnya tetap.',
    prac:[{q:'x^2 \\cdot x^5 = ?',a:'x^7'},{q:'2^3 \\cdot 2^4 = ?',a:'2^7 = 128'}]},
  div:{title:'Pembagian Bilangan Berpangkat',formula:'a^m : a^n = a^{m-n}',
    desc:'Jika dua bilangan berpangkat dengan basis yang sama dibagi, pangkatnya dikurangkan (pangkat pembilang dikurangi pangkat penyebut).',
    prac:[{q:'x^7 : x^3 = ?',a:'x^4'},{q:'3^6 : 3^2 = ?',a:'3^4 = 81'}]},
  neg:{title:'Pangkat Negatif',formula:'a^{-n} = \\frac{1}{a^n}',
    desc:'Bilangan berpangkat negatif sama dengan kebalikannya. Contoh: \\(2^{-3} = \\frac{1}{8}\\) dan \\(b^{-3} = \\frac{1}{b^3}\\).',
    prac:[{q:'Nyatakan \\(5^{-2}\\) sebagai pecahan',a:'\\\\frac{1}{25}'},{q:'2^{-4} = ?',a:'\\\\frac{1}{16}'}]},
  zero:{title:'Pangkat Nol',formula:'a^0 = 1 \\;(a \\ne 0)',
    desc:'Setiap bilangan (selain nol) berpangkat nol nilainya 1.',
    prac:[{q:'17^0 = ?',a:'1'},{q:'(-5)^0 = ?',a:'1'}]},
  powpow:{title:'Pangkat dari Pangkat',formula:'(a^m)^n = a^{m \\times n}',
    desc:'Pangkat yang dipangkatkan berarti pangkatnya dikalikan.',
    prac:[{q:'(x^2)^3 = ?',a:'x^6'},{q:'(2^3)^2 = ?',a:'2^6 = 64'}]},
  frac:{title:'Pangkat Pecahan',formula:'a^{\\frac{m}{n}} = \\sqrt[n]{a^m}',
    desc:'Pangkat berbentuk pecahan berkaitan dengan akar. \\(a^{\\frac{1}{2}} = \\sqrt{a}\\).',
    prac:[{q:'a^{\\frac{1}{2}} = ?',a:'\\sqrt{a}'},{q:'x^{\\frac{3}{2}} = ?',a:'\\sqrt{x^3} = x\\sqrt{x}'}]},
  coef:{title:'Membagi Koefisien',formula:'\\frac{p\\,x^m}{q\\,x^n} = \\frac{p}{q}\\,x^{m-n}',
    desc:'Saat membagi, koefisien (bilangan di depan variabel) juga harus dibagi. Contoh: \\(24a : 8a = 3\\).',
    prac:[{q:'20x^5 : 5x^2 = ?',a:'4x^3'}]},
  simplify:{title:'Menyederhanakan Bentuk Akar',formula:'\\sqrt{ab} = \\sqrt{a}\\sqrt{b}',
    desc:'Keluarkan faktor kuadrat sempurna dari dalam akar. Contoh: \\(\\sqrt{32} = \\sqrt{16\\cdot2} = 4\\sqrt{2}\\).',
    prac:[{q:'\\sqrt{18} = ?',a:'3\\sqrt{2}'},{q:'\\sqrt{50} = ?',a:'5\\sqrt{2}'}]},
  combine:{title:'Menjumlahkan Suku Sejenis Akar',formula:'a\\sqrt{k} \\pm b\\sqrt{k} = (a \\pm b)\\sqrt{k}',
    desc:'Suku dengan akar yang sama dapat dijumlah atau dikurangkan. Contoh: \\(4\\sqrt{2} - 3\\sqrt{2} = \\sqrt{2}\\).',
    prac:[{q:'5\\sqrt{3} - 7\\sqrt{3} = ?',a:'-2\\sqrt{3}'},{q:'3\\sqrt{2} + 2\\sqrt{2} = ?',a:'5\\sqrt{2}'}]},
  sign:{title:'Tanda Positif dan Negatif',formula:'',
    desc:'Perhatikan tanda setiap suku saat menjumlahkan/mengurangkan. Contoh: \\(5\\sqrt{3} - 7\\sqrt{3} = (5-7)\\sqrt{3} = -2\\sqrt{3}\\).',
    prac:[{q:'-4\\sqrt{5} + 6\\sqrt{5} = ?',a:'2\\sqrt{5}'}]},
  rat:{title:'Merasionalkan Penyebut',formula:'\\frac{5}{\\sqrt{2}} \\times \\frac{\\sqrt{2}}{\\sqrt{2}} = \\frac{5\\sqrt{2}}{2}',
    desc:'Kalikan pembilang dan penyebut dengan akar yang sama agar penyebut tidak lagi mengandung akar.',
    prac:[{q:'Rasionalkan \\(\\frac{3}{\\sqrt{3}}\\)',a:'\\sqrt{3}'},{q:'Rasionalkan \\(\\frac{2}{\\sqrt{2}}\\)',a:'\\sqrt{2}'}]},
  ratsimp:{title:'Menyederhanakan Hasil Rasionalisasi',formula:'(\\sqrt{a}+b)(\\sqrt{a}-b) = a - b^2',
    desc:'Setelah mengalikan bentuk sekawan, sederhanakan hasilnya. Ingat \\(\\sqrt{a}\\cdot\\sqrt{a} = a\\).',
    prac:[{q:'(\\sqrt{6}-2)(\\sqrt{6}+2) = ?',a:'6 - 4 = 2'},{q:'\\sqrt{5}\\cdot\\sqrt{5} = ?',a:'5'}]},
  fracdiv:{title:'Pembagian Pangkat Pecahan',formula:'\\frac{a^m}{a^n} = a^{m-n}',
    desc:'Saat membagi, pangkat dikurangkan, termasuk pangkat pecahan. Contoh: \\(b : b^{\\frac{3}{5}} = b^{1 - \\frac{3}{5}} = b^{\\frac{2}{5}}\\).',
    prac:[{q:'a : a^{\\frac{1}{3}} = ?',a:'a^{\\frac{2}{3}}'}]},
  partial:{title:'Menyelesaikan Seluruh Soal',formula:'',
    desc:'Pastikan semua bagian soal dikerjakan sampai tuntas, bukan hanya sebagian.',
    prac:[{q:'#TXT#Tips',a:'#TXT#Baca kembali soalnya dan telusuri setiap langkah.'}]},
  subs:{title:'Substitusi Nilai',formula:'',
    desc:'Gantikan setiap variabel dengan nilai yang diberikan, lalu hitung langkah demi langkah.',
    prac:[{q:'Jika \\(a=2\\), hitung \\(a^3\\)',a:'8'}]}
};

/* ============================================================
   LAPIS 3 : Data soal (variasi + opsi diagnosis)
   ============================================================ */
function buildQ1(p,q,an,bn,cn,ad,bd,cd){
  var coef=p/q, A=an-ad, B=bn-bd, C=cn-cd, O=-B, Aadd=an+ad, Cadd=cn+cd;
  return {
    questionLatex:'\\frac{'+p+' a^{'+an+'} b^{'+bn+'} c^{'+cn+'}}{'+q+' a^{'+ad+'} b^{'+bd+'} c^{'+cd+'}}',
    answer:coef+' a^{'+A+'} b^{'+B+'} c^{'+C+'}',
    vars:['a','b','c'],
    hint:[
      'Bagilah koefisiennya: \\( '+p+' : '+q+' = '+coef+' \\).',
      {title:'Kurangkan pangkat yang basisnya sama (tiap basis terpisah):', sub:[
        '\\( a^{'+an+'} : a^{'+ad+'} = a^{'+A+'} \\)',
        '\\( b^{'+bn+'} : b^{'+bd+'} = b^{'+B+'} \\)',
        '\\( c^{'+cn+'} : c^{'+cd+'} = c^{'+C+'} \\)'
      ]},
      'Karena pangkat b negatif, \\( b^{'+B+'} = \\frac{1}{b^{'+O+'}} \\) sehingga pindah ke penyebut.',
    ],
    options:[
      {latex:coef+' a^{'+A+'} b^{'+B+'} c^{'+C+'}', correct:true},
      {latex:coef+' a^{'+A+'} b^{'+O+'} c^{'+C+'}', concept:'neg', text:'Pangkat negatif pada b diabaikan. b^{'+B+'} ditulis b^{'+O+'} (tanda minusnya hilang). Ingat b^{-n} = 1/b^n.'},
      {latex:p+' a^{'+A+'} b^{'+B+'} c^{'+C+'}', concept:'coef', text:'Koefisien '+p+' dan '+q+' tidak dibagi. Seharusnya koefisiennya '+coef+' (hasil dari '+p+'/'+q+').'},
      {latex:coef+' a^{'+Aadd+'} b^{'+B+'} c^{'+C+'}', concept:'div', text:'Pangkat a salah. a^{'+an+'} : a^{'+ad+'} = a^{'+A+'}, tetapi kamu menulis a^{'+Aadd+'}. Ingat a^m : a^n = a^{m-n} (pangkat dikurangkan).'},
      {latex:coef+' a^{'+A+'} b^{'+B+'} c^{'+Cadd+'}', concept:'div', text:'Pangkat c salah. c^{'+cn+'} : c^{'+cd+'} = c^{'+C+'}, bukan c^{'+Cadd+'}. Ingat a^m : a^n = a^{m-n}.'}
    ]
  };
}
var Q1=[
  buildQ1(36,6, 4,-1,7, 2,2,3),
  buildQ1(48,12,5,-2,6, -1,3,2),
  buildQ1(27,9, 3,2,5, 1,-1,2),
  buildQ1(20,5, 6,-3,4, -2,2,1)
];

var Q2=[
 {questionLatex:'\\frac{a^{4} b^{3} c^{2}}{a^{2} b^{5} c d^{0}}', given:'a = 3, b = 2, c = 1, d = 7', answer:'\\frac{9}{4}', vars:null,
  hint:[
   {title:'Sederhanakan pangkat tiap basis dulu:', sub:[
     '\\( a^4 : a^2 = a^2 \\)',
     '\\( b^3 : b^5 = b^{-2} = \\frac{1}{b^2} \\)',
     '\\( c^2 : c = c \\)',
     '\\( d^0 = 1 \\)'
   ]},
  ],
  options:[
   {latex:'\\frac{9}{4}',correct:true},
   {latex:'9',concept:'neg',text:'Kamu menghilangkan b karena b berpangkat negatif. Padahal b^{-2} = 1/b^2 = 1/4, tidak hilang.'},
   {latex:'\\frac{9}{28}',concept:'zero',text:'Kamu memakai d = 7 sebagai penyebut. Padahal d^0 = 1, sehingga d tidak berpengaruh.'},
   {latex:'36',concept:'neg',text:'Pangkat negatif b^{-2} ditulis sebagai b^2 (tanda salah). Seharusnya b^{-2} berada di penyebut.'},
   {latex:'\\frac{1}{4}',concept:'partial',text:'Kamu hanya menghitung b^{-2} = 2^{-2} = 1/4, tetapi mengabaikan a dan c.'}]},
 {questionLatex:'\\frac{a^{3} b^{2} c^{4}}{a b^{4} c^{2} d^{0}}', given:'a = 4, b = 3, c = 1, d = 5', answer:'\\frac{16}{9}', vars:null,
  hint:[
   {title:'Sederhanakan pangkat tiap basis dulu:', sub:[
     '\\( a^3 : a = a^2 \\)',
     '\\( b^2 : b^4 = b^{-2} = \\frac{1}{b^2} \\)',
     '\\( c^4 : c^2 = c^2 \\)',
     '\\( d^0 = 1 \\)'
   ]},
  ],
  options:[
   {latex:'\\frac{16}{9}',correct:true},
   {latex:'16',concept:'neg',text:'b^{-2} dihilangkan. Seharusnya b^{-2} = 1/b^2 = 1/9, sehingga hasilnya dibagi 9.'},
   {latex:'\\frac{16}{45}',concept:'zero',text:'Kamu memakai d = 5 sebagai penyebut, padahal d^0 = 1.'},
   {latex:'144',concept:'neg',text:'b^{-2} ditulis sebagai b^2 (tanda salah), sehingga 16 dikali 9 = 144.'},
   {latex:'\\frac{1}{9}',concept:'partial',text:'Hanya b^{-2} yang dihitung, a dan c diabaikan.'}]},
 {questionLatex:'\\frac{a^{5} b^{3} c}{a^{2} b^{6} c d^{0}}', given:'a = 2, b = 2, c = 3, d = 13', answer:'1', vars:null,
  hint:[
   {title:'Sederhanakan pangkat tiap basis dulu:', sub:[
     '\\( a^5 : a^2 = a^3 \\)',
     '\\( b^3 : b^6 = b^{-3} = \\frac{1}{b^3} \\)',
     '\\( c : c = 1 \\)',
     '\\( d^0 = 1 \\)'
   ]},
  ],
  options:[
   {latex:'1',correct:true},
   {latex:'8',concept:'neg',text:'b^{-3} dihilangkan. Seharusnya b^{-3} = 1/8, sehingga hasil dibagi 8.'},
   {latex:'\\frac{1}{13}',concept:'zero',text:'Kamu memakai d = 13 sebagai penyebut, padahal d^0 = 1.'},
   {latex:'64',concept:'neg',text:'b^{-3} ditulis b^3 (tanda salah): 8 dikali 8 = 64.'},
   {latex:'\\frac{1}{8}',concept:'partial',text:'Hanya b^{-3} yang dihitung, a dan c diabaikan.'}]},
 {questionLatex:'\\frac{a^{2} b^{4} c^{3}}{a b^{6} c d^{0}}', given:'a = 3, b = 2, c = 5, d = 11', answer:'\\frac{75}{4}', vars:null,
  hint:[
   {title:'Sederhanakan pangkat tiap basis dulu:', sub:[
     '\\( a^2 : a = a \\)',
     '\\( b^4 : b^6 = b^{-2} = \\frac{1}{b^2} \\)',
     '\\( c^3 : c = c^2 \\)',
     '\\( d^0 = 1 \\)'
   ]},
  ],
  options:[
   {latex:'\\frac{75}{4}',correct:true},
   {latex:'75',concept:'neg',text:'b^{-2} dihilangkan. Seharusnya b^{-2} = 1/4, sehingga hasil dibagi 4.'},
   {latex:'\\frac{75}{44}',concept:'zero',text:'Kamu memakai d = 11 sebagai penyebut, padahal d^0 = 1.'},
   {latex:'300',concept:'neg',text:'b^{-2} ditulis b^2 (tanda salah): 75 dikali 4 = 300.'},
   {latex:'\\frac{1}{4}',concept:'partial',text:'Hanya b^{-2} yang dihitung, a dan c diabaikan.'}]}
];

var Q3=[
 {questionLatex:'\\left(\\frac{a^{\\frac{1}{2}}}{b}\\right)^{\\frac{2}{3}} \\times \\left(\\frac{a^{-\\frac{1}{3}}}{b^{\\frac{1}{2}}}\\right)^{-3}', answer:'a^{\\frac{4}{3}} b^{\\frac{5}{6}}', vars:['a','b'],
  hint:[
   'Gunakan \\( (x^m)^n=x^{m\\cdot n} \\) pada tiap faktor.',
   'Faktor pertama: \\( (a^{\\frac{1}{2}})^{\\frac{2}{3}}=a^{\\frac{1}{3}} \\), dan \\( b^{-\\frac{2}{3}} \\).',
   'Faktor kedua: \\( (a^{-\\frac{1}{3}})^{-3}=a^1 \\), dan \\( b^{\\frac{3}{2}} \\).',
  ],
  options:[
   {latex:'a^{\\frac{4}{3}} b^{\\frac{5}{6}}',correct:true},
   {latex:'a^{\\frac{1}{3}} b^{-\\frac{2}{3}}',concept:'partial',text:'Hanya bagian pertama yang diselesaikan; bagian kedua (yang dipangkatkan -3) belum dikerjakan.'},
   {latex:'a^{\\frac{4}{3}} b',concept:'fracdiv',text:'Pangkat b salah. \\( b^{\\frac{3}{2}} : b^{\\frac{2}{3}} = b^{\\frac{3}{2}-\\frac{2}{3}} = b^{\\frac{5}{6}} \\), bukan b.'},
   {latex:'a^{-\\frac{1}{2}} b^{-\\frac{7}{6}}',concept:'powpow',text:'Aturan (a^m)^n salah (pangkat seharusnya dikalikan) dan pangkat negatif tidak dibalik.'},
   {latex:'a^{\\frac{4}{3}} b^{2}',concept:'frac',text:'Pangkat pecahan tidak dipertahankan. Ingat \\( a^{\\frac{m}{n}} \\) tetap berpangkat pecahan.'}]},
 {questionLatex:'\\left(\\frac{a^{\\frac{2}{3}}}{b}\\right)^{\\frac{3}{4}} \\times \\left(\\frac{a^{-\\frac{1}{4}}}{b^{\\frac{1}{3}}}\\right)^{-4}', answer:'a^{\\frac{3}{2}} b^{\\frac{7}{12}}', vars:['a','b'],
  hint:[
   'Faktor pertama: \\( (a^{\\frac{2}{3}})^{\\frac{3}{4}}=a^{\\frac{1}{2}} \\), \\( b^{-\\frac{3}{4}} \\).',
   'Faktor kedua: \\( (a^{-\\frac{1}{4}})^{-4}=a^1 \\), \\( b^{\\frac{4}{3}} \\).',
  ],
  options:[
   {latex:'a^{\\frac{3}{2}} b^{\\frac{7}{12}}',correct:true},
   {latex:'a^{\\frac{1}{2}} b^{-\\frac{3}{4}}',concept:'partial',text:'Hanya bagian pertama yang diselesaikan.'},
   {latex:'a^{\\frac{3}{2}} b',concept:'fracdiv',text:'Pangkat b salah. \\( b^{\\frac{4}{3}} : b^{\\frac{3}{4}} = b^{\\frac{4}{3}-\\frac{3}{4}} = b^{\\frac{7}{12}} \\), bukan b.'},
   {latex:'a^{-\\frac{1}{2}} b^{-\\frac{11}{12}}',concept:'powpow',text:'Aturan (a^m)^n salah dan pangkat negatif tidak dibalik.'},
   {latex:'a^{\\frac{3}{2}} b^{2}',concept:'frac',text:'Pangkat pecahan tidak dipertahankan.'}]},
 {questionLatex:'\\left(\\frac{a^{\\frac{3}{5}}}{b}\\right)^{\\frac{5}{6}} \\times \\left(\\frac{a^{-\\frac{2}{3}}}{b^{\\frac{1}{2}}}\\right)^{-3}', answer:'a^{\\frac{5}{2}} b^{\\frac{2}{3}}', vars:['a','b'],
  hint:[
   'Faktor pertama: \\( (a^{\\frac{3}{5}})^{\\frac{5}{6}}=a^{\\frac{1}{2}} \\), \\( b^{-\\frac{5}{6}} \\).',
   'Faktor kedua: \\( (a^{-\\frac{2}{3}})^{-3}=a^2 \\), \\( b^{\\frac{3}{2}} \\).',
  ],
  options:[
   {latex:'a^{\\frac{5}{2}} b^{\\frac{2}{3}}',correct:true},
   {latex:'a^{\\frac{1}{2}} b^{-\\frac{5}{6}}',concept:'partial',text:'Hanya bagian pertama yang diselesaikan.'},
   {latex:'a^{\\frac{5}{2}} b^{3}',concept:'fracdiv',text:'Pangkat b salah. \\( b^{\\frac{5}{6}} : b^{\\frac{1}{2}} = b^{\\frac{5}{6}-\\frac{1}{2}} = b^{\\frac{1}{3}} \\), bukan b^3.'},
   {latex:'a^{-1} b^{-\\frac{7}{3}}',concept:'powpow',text:'Aturan (a^m)^n salah dan pangkat negatif tidak dibalik.'},
   {latex:'a^{\\frac{5}{2}} b^{2}',concept:'frac',text:'Pangkat pecahan tidak dipertahankan.'}]},
 {questionLatex:'\\left(\\frac{a^{\\frac{1}{4}}}{b}\\right)^{\\frac{4}{5}} \\times \\left(\\frac{a^{-\\frac{1}{5}}}{b^{\\frac{1}{2}}}\\right)^{-2}', answer:'a^{\\frac{3}{5}} b^{\\frac{1}{5}}', vars:['a','b'],
  hint:[
   'Faktor pertama: \\( (a^{\\frac{1}{4}})^{\\frac{4}{5}}=a^{\\frac{1}{5}} \\), \\( b^{-\\frac{4}{5}} \\).',
   'Faktor kedua: \\( (a^{-\\frac{1}{5}})^{-2}=a^{\\frac{2}{5}} \\), \\( b^1 \\).',
  ],
  options:[
   {latex:'a^{\\frac{3}{5}} b^{\\frac{1}{5}}',correct:true},
   {latex:'a^{\\frac{1}{5}} b^{-\\frac{4}{5}}',concept:'partial',text:'Hanya bagian pertama yang diselesaikan.'},
   {latex:'a^{\\frac{3}{5}} b^{1}',concept:'fracdiv',text:'Pangkat b salah. \\( b^{\\frac{4}{5}} : b^{\\frac{1}{2}} = b^{\\frac{4}{5}-\\frac{1}{2}} = b^{\\frac{3}{10}} \\), bukan b.'},
   {latex:'a^{-\\frac{1}{5}} b^{-\\frac{4}{5}}',concept:'powpow',text:'Aturan (a^m)^n salah dan pangkat negatif tidak dibalik.'},
   {latex:'a^{\\frac{3}{5}} b^{2}',concept:'frac',text:'Pangkat pecahan tidak dipertahankan.'}]}
];

var Q4=[
 {questionLatex:'2\\sqrt{5}+2\\sqrt{50}-3\\sqrt{8}+12\\sqrt{2}', answer:'2\\sqrt{5}+16\\sqrt{2}', vars:null, form:'radical',
  hint:[
   'Sederhanakan tiap akar: \\\\( \\\\sqrt{50}=5\\\\sqrt{2} \\\\), \\\\( \\\\sqrt{8}=2\\\\sqrt{2} \\\\), \\\\( \\\\sqrt{5} \\\\) tetap.',
   'Kalikan dengan koefisiennya: \\\\( 2\\\\sqrt{50}=10\\\\sqrt{2} \\\\), \\\\( 3\\\\sqrt{8}=6\\\\sqrt{2} \\\\).',
   'Gabungkan suku sejenis \\\\( \\\\sqrt{2} \\\\): \\\\( 10-6+12=16 \\\\).',
  ],
  options:[
   {latex:'2\\sqrt{5}+16\\sqrt{2}',correct:true},
   {latex:'2\\sqrt{5}+22\\sqrt{2}',concept:'sign',text:'Koefisien \\sqrt{2} dijumlahkan salah: 10-6+12 = 16, bukan 22. Perhatikan tanda -6.'},
   {latex:'2\\sqrt{5}+10\\sqrt{2}-6\\sqrt{2}+12\\sqrt{2}',concept:'combine',text:'Tiap akar sudah disederhanakan, tetapi suku sejenis \\sqrt{2} belum digabung.'},
   {latex:'2\\sqrt{5}+2\\sqrt{50}-6\\sqrt{2}+12\\sqrt{2}',concept:'simplify',text:'\\sqrt{50} belum disederhanakan penuh. \\sqrt{50} = 5\\sqrt{2}, jadi 2\\sqrt{50} = 10\\sqrt{2}.'},
   {latex:'2\\sqrt{5}-8\\sqrt{2}',concept:'sign',text:'Tanda suku 12\\sqrt{2} salah. 10-6+12 = 16, bukan 10-6-12 = -8.'}]},
 {questionLatex:'3\\sqrt{20}+2\\sqrt{45}-4\\sqrt{5}+\\sqrt{80}', answer:'12\\sqrt{5}', vars:null, form:'radical',
  hint:[
   '\\\\( \\\\sqrt{20}=2\\\\sqrt{5} \\\\), \\\\( \\\\sqrt{45}=3\\\\sqrt{5} \\\\), \\\\( \\\\sqrt{80}=4\\\\sqrt{5} \\\\)',
   'Dengan koefisien: \\\\( 3\\\\sqrt{20}=6\\\\sqrt{5} \\\\), \\\\( 2\\\\sqrt{45}=6\\\\sqrt{5} \\\\), \\\\( \\\\sqrt{80}=4\\\\sqrt{5} \\\\)',
   'Gabungkan: \\\\( 6+6-4+4=12 \\\\).'
  ],
  options:[
   {latex:'12\\sqrt{5}',correct:true},
   {latex:'20\\sqrt{5}',concept:'sign',text:'Tanda suku -4\\sqrt{5} hilang. 6+6-4+4 = 12, bukan 20.'},
   {latex:'6\\sqrt{5}+6\\sqrt{5}-4\\sqrt{5}+4\\sqrt{5}',concept:'combine',text:'Setiap akar sudah disederhanakan, tetapi suku sejenis \\sqrt{5} belum digabung.'},
   {latex:'6\\sqrt{5}+2\\sqrt{45}-4\\sqrt{5}+4\\sqrt{5}',concept:'simplify',text:'\\sqrt{45} belum disederhanakan penuh. \\sqrt{45} = 3\\sqrt{5}, jadi 2\\sqrt{45} = 6\\sqrt{5}.'},
   {latex:'-12\\sqrt{5}',concept:'sign',text:'Tanda seluruh suku terbalik. Hasilnya tetap positif 12\\sqrt{5}.'}]},
 {questionLatex:'2\\sqrt{18}+3\\sqrt{8}-\\sqrt{50}+5\\sqrt{2}', answer:'12\\sqrt{2}', vars:null, form:'radical',
  hint:[
   '\\\\( \\\\sqrt{18}=3\\\\sqrt{2} \\\\), \\\\( \\\\sqrt{8}=2\\\\sqrt{2} \\\\), \\\\( \\\\sqrt{50}=5\\\\sqrt{2} \\\\)',
   'Dengan koefisien: \\\\( 2\\\\sqrt{18}=6\\\\sqrt{2} \\\\), \\\\( 3\\\\sqrt{8}=6\\\\sqrt{2} \\\\), \\\\( -\\\\sqrt{50}=-5\\\\sqrt{2} \\\\)',
   'Gabungkan: \\\\( 6+6-5+5=12 \\\\).'
  ],
  options:[
   {latex:'12\\sqrt{2}',correct:true},
   {latex:'22\\sqrt{2}',concept:'sign',text:'Tanda suku -\\sqrt{50} dan +5\\sqrt{2} keliru. 6+6-5+5 = 12, bukan 22.'},
   {latex:'6\\sqrt{2}+6\\sqrt{2}-5\\sqrt{2}+5\\sqrt{2}',concept:'combine',text:'Suku sejenis \\sqrt{2} belum digabung.'},
   {latex:'6\\sqrt{2}+3\\sqrt{8}-5\\sqrt{2}+5\\sqrt{2}',concept:'simplify',text:'\\sqrt{8} belum disederhanakan penuh. \\sqrt{8} = 2\\sqrt{2}, jadi 3\\sqrt{8} = 6\\sqrt{2}.'},
   {latex:'2\\sqrt{2}',concept:'combine',text:'Penjumlahan koefisien salah: 6+6-5+5 = 12, bukan 2.'}]},
 {questionLatex:'\\sqrt{12}-2\\sqrt{27}+4\\sqrt{3}+5\\sqrt{75}', answer:'25\\sqrt{3}', vars:null, form:'radical',
  hint:[
   '\\\\( \\\\sqrt{12}=2\\\\sqrt{3} \\\\), \\\\( \\\\sqrt{27}=3\\\\sqrt{3} \\\\), \\\\( \\\\sqrt{75}=5\\\\sqrt{3} \\\\)',
   'Dengan koefisien: \\\\( \\\\sqrt{12}=2\\\\sqrt{3} \\\\), \\\\( -2\\\\sqrt{27}=-6\\\\sqrt{3} \\\\), \\\\( 5\\\\sqrt{75}=25\\\\sqrt{3} \\\\)',
   'Gabungkan: \\\\( 2-6+4+25=25 \\\\).'
  ],
  options:[
   {latex:'25\\sqrt{3}',correct:true},
   {latex:'37\\sqrt{3}',concept:'sign',text:'Tanda suku -6\\sqrt{3} hilang. 2-6+4+25 = 25, bukan 37.'},
   {latex:'2\\sqrt{3}-6\\sqrt{3}+4\\sqrt{3}+25\\sqrt{3}',concept:'combine',text:'Suku sejenis \\sqrt{3} belum digabung.'},
   {latex:'2\\sqrt{3}-2\\sqrt{27}+4\\sqrt{3}+25\\sqrt{3}',concept:'simplify',text:'\\sqrt{27} belum disederhanakan penuh. \\sqrt{27} = 3\\sqrt{3}, jadi -2\\sqrt{27} = -6\\sqrt{3}.'},
   {latex:'-25\\sqrt{3}',concept:'sign',text:'Tanda seluruh suku terbalik. Hasilnya tetap positif 25\\sqrt{3}.'}]}
];

var Q5A=[
 {questionLatex:'\\frac{7}{\\sqrt{3}}', answer:'\\frac{7\\sqrt{3}}{3}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan \\( \\frac{\\sqrt{3}}{\\sqrt{3}} \\).',
   '\\( \\frac{7}{\\sqrt{3}}\\cdot\\frac{\\sqrt{3}}{\\sqrt{3}}=\\frac{7\\sqrt{3}}{3} \\).',
   'Ingat \\( \\sqrt{3}\\cdot\\sqrt{3}=3 \\).'
  ],
  options:[
   {latex:'\\frac{7\\sqrt{3}}{3}',correct:true},
   {latex:'7\\sqrt{3}',concept:'rat',text:'Penyebut dilupakan. Setelah mengalikan dengan \\sqrt{3}/\\sqrt{3}, penyebut menjadi 3, sehingga hasil harus dibagi 3.'},
   {latex:'\\frac{7}{3}',concept:'rat',text:'Akar dihilangkan begitu saja. Harusnya kalikan dengan \\sqrt{3}/\\sqrt{3} menjadi 7\\sqrt{3}/3.'},
   {latex:'\\frac{7\\sqrt{3}}{\\sqrt{3}}',concept:'ratsimp',text:'Penyebut belum disederhanakan: \\sqrt{3}\\cdot\\sqrt{3} = 3.'},
   {latex:'\\frac{49}{3\\sqrt{3}}',concept:'rat',text:'Pembilang salah dikali: 7\\cdot\\sqrt{3} = 7\\sqrt{3}, bukan 7\\cdot7.'}]},
 {questionLatex:'\\frac{6}{\\sqrt{5}}', answer:'\\frac{6\\sqrt{5}}{5}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan \\( \\frac{\\sqrt{5}}{\\sqrt{5}} \\).',
   '\\( \\frac{6}{\\sqrt{5}}\\cdot\\frac{\\sqrt{5}}{\\sqrt{5}}=\\frac{6\\sqrt{5}}{5} \\).'
  ],
  options:[
   {latex:'\\frac{6\\sqrt{5}}{5}',correct:true},
   {latex:'6\\sqrt{5}',concept:'rat',text:'Penyebut dilupakan. Hasil dibagi 5.'},
   {latex:'\\frac{6}{5}',concept:'rat',text:'Akar dihilangkan begitu saja.'},
   {latex:'\\frac{6\\sqrt{5}}{\\sqrt{5}}',concept:'ratsimp',text:'Penyebut belum disederhanakan: \\sqrt{5}\\cdot\\sqrt{5} = 5.'},
   {latex:'\\frac{36}{5\\sqrt{5}}',concept:'rat',text:'Pembilang salah dikali: 6\\cdot\\sqrt{5} = 6\\sqrt{5}.'}]},
 {questionLatex:'\\frac{8}{\\sqrt{2}}', answer:'4\\sqrt{2}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan \\( \\frac{\\sqrt{2}}{\\sqrt{2}} \\).',
   '\\( \\frac{8}{\\sqrt{2}}\\cdot\\frac{\\sqrt{2}}{\\sqrt{2}}=\\frac{8\\sqrt{2}}{2}=4\\sqrt{2} \\).'
  ],
  options:[
   {latex:'4\\sqrt{2}',correct:true},
   {latex:'8\\sqrt{2}',concept:'rat',text:'Hasil belum dibagi: 8\\sqrt{2}/2 = 4\\sqrt{2}.'},
   {latex:'4',concept:'rat',text:'Akar dihilangkan begitu saja.'},
   {latex:'\\frac{8\\sqrt{2}}{\\sqrt{2}}',concept:'ratsimp',text:'Penyebut belum disederhanakan: \\sqrt{2}\\cdot\\sqrt{2} = 2.'},
   {latex:'\\frac{64}{2\\sqrt{2}}',concept:'rat',text:'Pembilang salah dikali: 8\\cdot\\sqrt{2} = 8\\sqrt{2}.'}]},
 {questionLatex:'\\frac{9}{\\sqrt{6}}', answer:'\\frac{3\\sqrt{6}}{2}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan \\( \\frac{\\sqrt{6}}{\\sqrt{6}} \\).',
   '\\( \\frac{9}{\\sqrt{6}}\\cdot\\frac{\\sqrt{6}}{\\sqrt{6}}=\\frac{9\\sqrt{6}}{6}=\\frac{3\\sqrt{6}}{2} \\).'
  ],
  options:[
   {latex:'\\frac{3\\sqrt{6}}{2}',correct:true},
   {latex:'9\\sqrt{6}',concept:'rat',text:'Hasil belum dibagi: 9\\sqrt{6}/6 = 3\\sqrt{6}/2.'},
   {latex:'\\frac{9}{6}',concept:'rat',text:'Akar dihilangkan begitu saja.'},
   {latex:'\\frac{9\\sqrt{6}}{\\sqrt{6}}',concept:'ratsimp',text:'Penyebut belum disederhanakan: \\sqrt{6}\\cdot\\sqrt{6} = 6.'},
   {latex:'\\frac{9\\sqrt{6}}{6}',concept:'ratsimp',text:'Hasil ini masih bisa disederhanakan: 9/6 = 3/2.'}]}
];

var Q5B=[
 {questionLatex:'\\frac{\\sqrt{5}+1}{\\sqrt{5}-1}', answer:'\\frac{3}{2}+\\frac{\\sqrt{5}}{2}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan bentuk sekawan penyebut \\( \\frac{\\sqrt{5}+1}{\\sqrt{5}+1} \\).',
   'Penyebut: \\( (\\sqrt{5})^2-1^2=5-1=4 \\).',
   'Pembilang: \\( (\\sqrt{5}+1)^2=5+2\\sqrt{5}+1=6+2\\sqrt{5} \\).',
  ],
  options:[
   {latex:'\\frac{3}{2}+\\frac{\\sqrt{5}}{2}',correct:true},
   {latex:'6+2\\sqrt{5}',concept:'ratsimp',text:'Penyebut (\\sqrt{5})^2-1 = 4 belum dibagikan. Seharusnya (6+2\\sqrt{5})/4 = 3/2+\\sqrt{5}/2.'},
   {latex:'\\frac{3}{2}+\\sqrt{5}',concept:'ratsimp',text:'Membagi hasil salah: \\sqrt{5} harus dibagi 2 juga.'},
   {latex:'\\frac{6+2\\sqrt{5}}{4}',concept:'ratsimp',text:'Hasil ini masih bisa disederhanakan dengan membagi 2.'},
   {latex:'3+\\sqrt{5}',concept:'ratsimp',text:'Membagi hasil salah: (6+2\\sqrt{5})/4 = 3/2+\\sqrt{5}/2, bukan 3+\\sqrt{5}.'}]},
 {questionLatex:'\\frac{\\sqrt{7}+2}{\\sqrt{7}-2}', answer:'\\frac{11+4\\sqrt{7}}{3}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan \\( \\frac{\\sqrt{7}+2}{\\sqrt{7}+2} \\).',
   'Penyebut: \\( (\\sqrt{7})^2-2^2=7-4=3 \\).',
   'Pembilang: \\( (\\sqrt{7}+2)^2=7+4\\sqrt{7}+4=11+4\\sqrt{7} \\).',
  ],
  options:[
   {latex:'\\frac{11+4\\sqrt{7}}{3}',correct:true},
   {latex:'11+4\\sqrt{7}',concept:'ratsimp',text:'Penyebut (\\sqrt{7})^2-4 = 3 belum dibagikan.'},
   {latex:'\\frac{11}{3}+4\\sqrt{7}',concept:'ratsimp',text:'Membagi hasil salah: 4\\sqrt{7} harus dibagi 3 juga.'},
   {latex:'\\frac{11+4\\sqrt{7}}{9}',concept:'ratsimp',text:'Penyebut dihitung salah. (\\sqrt{7}-2)(\\sqrt{7}+2) = 7-4 = 3, bukan 9.'},
   {latex:'\\frac{11+4\\sqrt{7}}{7}',concept:'ratsimp',text:'Penyebut dihitung salah, seharusnya 7-4 = 3, bukan 7.'}]},
 {questionLatex:'\\frac{3+\\sqrt{2}}{3-\\sqrt{2}}', answer:'\\frac{11+6\\sqrt{2}}{7}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan \\( \\frac{3+\\sqrt{2}}{3+\\sqrt{2}} \\).',
   'Penyebut: \\( 3^2-(\\sqrt{2})^2=9-2=7 \\).',
   'Pembilang: \\( (3+\\sqrt{2})^2=9+6\\sqrt{2}+2=11+6\\sqrt{2} \\).',
  ],
  options:[
   {latex:'\\frac{11+6\\sqrt{2}}{7}',correct:true},
   {latex:'11+6\\sqrt{2}',concept:'ratsimp',text:'Penyebut (\\sqrt{2})^2-9 = 9-2 = 7 belum dibagikan.'},
   {latex:'\\frac{11}{7}+6\\sqrt{2}',concept:'ratsimp',text:'Membagi hasil salah: 6\\sqrt{2} harus dibagi 7 juga.'},
   {latex:'\\frac{11+6\\sqrt{2}}{14}',concept:'ratsimp',text:'Penyebut dihitung salah. (3-\\sqrt{2})(3+\\sqrt{2}) = 9-2 = 7, bukan 14.'},
   {latex:'\\frac{11+6\\sqrt{2}}{2}',concept:'ratsimp',text:'Penyebut dihitung salah, seharusnya 7, bukan 2.'}]},
 {questionLatex:'\\frac{\\sqrt{3}+1}{\\sqrt{3}-1}', answer:'2+\\sqrt{3}', vars:null, form:'rationalize',
  hint:[
   'Kalikan dengan \\( \\frac{\\sqrt{3}+1}{\\sqrt{3}+1} \\).',
   'Penyebut: \\( (\\sqrt{3})^2-1^2=3-1=2 \\).',
   'Pembilang: \\( (\\sqrt{3}+1)^2=3+2\\sqrt{3}+1=4+2\\sqrt{3} \\).',
  ],
  options:[
   {latex:'2+\\sqrt{3}',correct:true},
   {latex:'4+2\\sqrt{3}',concept:'ratsimp',text:'Penyebut (\\sqrt{3})^2-1 = 2 belum dibagikan. Seharusnya (4+2\\sqrt{3})/2 = 2+\\sqrt{3}.'},
   {latex:'2+2\\sqrt{3}',concept:'ratsimp',text:'Membagi hasil salah: 2\\sqrt{3}/2 = \\sqrt{3}, bukan 2\\sqrt{3}.'},
   {latex:'\\frac{4+2\\sqrt{3}}{2}',concept:'ratsimp',text:'Hasil ini masih bisa disederhanakan dengan membagi 2.'},
   {latex:'4+\\sqrt{3}',concept:'ratsimp',text:'Membagi hasil salah: (4+2\\sqrt{3})/2 = 2+\\sqrt{3}, bukan 4+\\sqrt{3}.'}]}
];

/* ============================================================
   LAPIS 4 : struktur soal
   ============================================================ */
var EXERCISES=[
  {num:'1', label:'Soal 1', title:'Perkalian, Pembagian & Pangkat Negatif', type:'symbol', qs:Q1, hintConcepts:['div','neg','coef']},
  {num:'2', label:'Soal 2', title:'Menentukan Nilai (Substitusi)', type:'number', qs:Q2, hintConcepts:['subs','neg','zero']},
  {num:'3', label:'Soal 3', title:'Pangkat Negatif & Pangkat Pecahan', type:'symbol', qs:Q3, hintConcepts:['powpow','frac','fracdiv','neg']},
  {num:'4', label:'Soal 4', title:'Menyederhanakan Bentuk Akar', type:'radical', qs:Q4, hintConcepts:['simplify','combine','sign']},
  {num:'5a',label:'Soal 5a',title:'Rasionalkan Penyebut (akar tunggal)', type:'rationalize', qs:Q5A, hintConcepts:['rat','ratsimp']},
  {num:'5b',label:'Soal 5b',title:'Rasionalkan Penyebut (bentuk sekawan)', type:'rationalize', qs:Q5B, hintConcepts:['ratsimp','rat','simplify']}
];

/* ============================================================
   LAPIS 5 : logika pengecekan
   ============================================================ */
function checkAnswer(v,s){
  if(v.form==='radical') return equiv(s,v.answer,[{},{}]) && radicalSimplest(s);
  if(v.form==='rationalize') return equiv(s,v.answer,[{},{}]) && !denominatorsHaveSqrt(s) && fracReduced(s);
  if(v.vars) return equiv(s,v.answer,randVars([v.vars,v.vars,v.vars,v.vars,v.vars,v.vars]));
  return equiv(s,v.answer,[{},{},{},{}]);
}
function matchOption(v,s){
  for(var i=0;i<v.options.length;i++){
    var o=v.options[i]; if(o.correct) continue;
    var eq;
    if(v.form==='radical'||v.form==='rationalize') eq=equiv(s,o.latex,[{}]);
    else if(v.vars) eq=equiv(s,o.latex,randVars([v.vars,v.vars,v.vars,v.vars,v.vars]));
    else eq=equiv(s,o.latex,[{}]);
    if(eq) return o;
  }
  return null;
}

/* ============================================================
   LAPIS 6 : rendering
   ============================================================ */
var cardsById={};
function $(sel,ctx){return (ctx||document).querySelector(sel);}

function escapeHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

// renderInline: jika string sudah memuat penanda \\( ... \\) biarkan apa adanya
// (memungkinkan teks biasa + rumus dalam satu kalimat). Jika diawali #TXT# = teks
// biasa murni. Selain itu dibungkus sebagai persamaan utuh.
function renderInline(s){
  if(s===undefined||s===null) return '';
  if(s.indexOf('#TXT#')===0) return s.slice(5);
  if(s.indexOf('\\(')>=0) return s;
  return '\\( '+s+' \\)';
}
function conceptHTML(key){
  var c=CONCEPTS[key]; if(!c) return '';
  var prac=c.prac.map(function(p,i){
    return '<div class="prac"><span class="qq">Latihan: '+renderInline(p.q)+'</span> <button class="btn tiny ghost ansbtn" data-n="'+i+'">lihat jawaban</button> <span class="ans" id="ans-'+key+'-'+i+'">'+renderInline(p.a)+'</span></div>';
  }).join('');
  return '<div class="material">'
    +'<div class="mtitle">'+escapeHtml(c.title)+'</div>'
    +(c.formula?'<div class="formula">\\( '+c.formula+' \\)</div>':'')
    +'<div class="desc">'+escapeHtml(c.desc)+'</div>'
    +prac
    +'</div>';
}

function optionHTML(v,o,idx){
  var cls='opt', tag='';
  if(o.mark){cls+=' mark'; tag=' (jawabanmu)';}
  if(o.picked)cls+=' picked';
  if(o.correct)cls+=' correct';
  return '<button class="'+cls+'" data-opt="'+idx+'">'
    +'<span class="idx">'+(idx+1)+'</span>'
    +'<span class="bod"><span class="math">\\( '+o.latex+' \\)</span>'
    +(o.text?'<span class="why">'+escapeHtml(o.text)+tag+'</span>':'')
    +'</span></button>';
}

function buildCard(ex){
  var card=document.createElement('div');
  card.className='card';
  card.innerHTML=''
    +'<div class="head"><span class="badge">'+ex.num+'</span><span class="title">'+escapeHtml(ex.title)+'</span></div>'
    +'<div class="prompt"></div>'
    +'<div class="given"></div>'
    +'<div class="qmath">\\( \\; \\)</div>'
    +'<div class="lab">Tulis jawabanmu: tekan tombol di bawah untuk membuat pecahan (atas/bawah), akar, atau pangkat, lalu isi tiap bagiannya. Gunakan tombol panah kiri/kanan untuk berpindah antar bagian (mis. pembilang ke penyebut). Tekan Periksa bila selesai.</div>'
    +'<div class="kbd"></div>'
    +'<div class="answer-row">'
    +  '<span class="mq-editable"></span>'
    +  '<button class="btn check">Periksa</button>'
    +  '<button class="btn ghost hintbtn">Petunjuk</button>'
    +'</div>'
    +'<div class="feedback"></div>'
    +'<div class="opts-wrap"><p class="hint">Belum tepat. Pilih opsi yang paling mendekati cara kamu menjawab:</p><div class="opts"></div></div>'
    +'<div class="diag"></div>'
    +'<div class="done-banner">Jawaban benar. Kamu bisa coba soal serupa untuk berlatih lagi.</div>'
    +'<div class="actions">'
    +  '<button class="btn similar">Buat Soal Serupa</button>'
    +  '<button class="btn ghost reset">Ketik Ulang</button>'
    +'</div>';
  return card;
}

function setCardQuestion(card, ex, vi){
  var v=ex.qs[vi];
  var promptTxt, givenTxt;
  switch(ex.type){
    case 'symbol':
      promptTxt = (ex.num==='1') ? 'Sederhanakan bentuk berikut:' : 'Sederhanakan bentuk berikut:';
      givenTxt='';
      break;
    case 'number':
      promptTxt='Tentukan nilai dari bentuk berikut:';
      givenTxt='Diketahui '+v.given;
      break;
    case 'radical':
      promptTxt='Sederhanakan bentuk akar berikut:';
      givenTxt='';
      break;
    case 'rationalize':
      promptTxt='Rasionalkan penyebut dari pecahan berikut:';
      givenTxt='';
      break;
  }
  card.querySelector('.prompt').textContent=promptTxt;
  card.querySelector('.given').textContent=givenTxt;
  card.querySelector('.qmath').innerHTML='\\( '+v.questionLatex+' \\)';
  card._v=v; card._ex=ex; card._vi=vi;
  resetCardState(card);
  if(typeof MathJax!=='undefined'){try{MathJax.typesetPromise([card]).catch(function(){});}catch(e){}}
}

function resetCardState(card){
  card.querySelector('.feedback').className='feedback';
  card.querySelector('.feedback').innerHTML='';
  card.querySelector('.opts-wrap').classList.remove('show');
  card.querySelector('.diag').className='diag';
  card.querySelector('.diag').innerHTML='';
  card.querySelector('.done-banner').classList.remove('show');
  card.querySelector('.mq-editable').focus();
}

function initEditor(card){
  // editor already created once per card
  return card.editor;
}

// Bersihkan isi editor MathQuill (latex('') yang benar-benar menghapus isi).
function clearEditor(card){
  var ed=card.editor; if(!ed) return;
  try{ ed.mathquill('latex',''); }
  catch(e){ try{ ed.latex(''); }catch(e2){ try{ ed.mathquill('write',''); }catch(e3){} } }
  try{ ed.focus(); }catch(e){}
}

/* ============================================================
   LAPIS 7 : referensi materi
   ============================================================ */
function renderRefs(){
  var keys=['mult','div','neg','zero','powpow','frac','coef','simplify','combine','sign','rat','ratsimp','fracdiv','subs','partial'];
  var h=keys.map(function(k){var c=CONCEPTS[k];return '<details class="ref"><summary>'+escapeHtml(c.title)+'</summary><div class="body">'+(c.formula?'\\( '+c.formula+' \\)<br>':'')+'<p>'+escapeHtml(c.desc)+'</p>'+conceptHTML(k)+'</div></details>';}).join('');
  document.getElementById('refpanel').innerHTML=h;
  if(typeof MathJax!=='undefined'){try{MathJax.typesetPromise([document.getElementById('refpanel')]).catch(function(){});}catch(e){}}
}

/* ============================================================
   LAPIS 8 : event handling
   ============================================================ */
// Tombol keyboard virtual. Menggunakan cmd('\\frac') dkk agar templat
// pecahan/akar/pangkat dibuat sebagai kotak yang bisa diedit
// (pembilang-penyebut, radikan, eksponen), bukan teks literal.
var KB=[
  {label:'x\u02e2', cmd:'^', type:'cmd', tip:'Pangkat (eksponen di atas)'},
  {label:'a/b', cmd:'\\frac', type:'cmd', tip:'Pecahan (pembilang & penyebut)'},
  {label:'\u221a', cmd:'\\sqrt', type:'cmd', tip:'Akar kuadrat'},
  {label:'\u00d7', cmd:'\\times', type:'cmd', tip:'Kali'},
  {label:'(', cmd:'(', type:'cmd', tip:'Kurung buka'},
  {label:')', cmd:')', type:'cmd', tip:'Kurung tutup'},
  {label:'\u232b', cmd:'Backspace', type:'keystroke', tip:'Hapus satu'}
];

function bind(card){
  var checkBtn=card.querySelector('.check');
  var hintBtn=card.querySelector('.hintbtn');
  var similarBtn=card.querySelector('.similar');
  var resetBtn=card.querySelector('.reset');

  // bangun keyboard virtual
  var kbd=card.querySelector('.kbd');
  KB.forEach(function(k){
    var b=document.createElement('button');
    b.textContent=k.label; b.setAttribute('title',k.tip); b.setAttribute('aria-label',k.tip);
    b.addEventListener('click',function(){
      var ed=card.editor; if(!ed) return;
      if(k.type==='keystroke'){
        try{ ed.keystroke(k.cmd); }catch(e){}
      }else{
        // cmd() membuat templat yang dapat diedit (pecahan atas-bawah,
        // akar, pangkat) dan menaruh kursor ke dalam kotak pertamanya.
        try{ ed.cmd(k.cmd); }
        catch(e){
          var fb={'^':'^{}','\\frac':'\\frac{}{}','\\sqrt':'\\sqrt{}','\\times':'\\times','(':'(',')':')'};
          try{ ed.write(fb[k.cmd]||k.cmd); }catch(e2){}
        }
      }
      try{ ed.focus(); }catch(e){}
    });
    kbd.appendChild(b);
  });

  checkBtn.addEventListener('click',function(){
    var v=card._v;
    var latex='';
    if(card.editor){ try{ latex=card.editor.mathquill('latex')||''; }catch(e){ try{ latex=card.editor.latex()||''; }catch(e2){ latex=''; } } }
    if(!latex || latex.trim()==='' || latex.trim()==='\\;'){ showFeedback(card,'Tulis jawabanmu pada kotak matematika terlebih dahulu.','bad'); return; }
    var ok=checkAnswer(v,latex);
    if(ok){
      showFeedback(card,'Benar. Kerja bagus, jawabanmu sudah tepat.','good');
      card.querySelector('.done-banner').classList.add('show');
      card.querySelector('.opts-wrap').classList.remove('show');
      card.querySelector('.diag').className='diag';
      checkBtn.disabled=false;
    }else{
      showFeedback(card,'Belum tepat. Perhatikan langkah-langkahnya. Pilih opsi di bawah yang paling mewakili jawabanmu.','bad');
      var matched=matchOption(v,latex);
      renderOptions(card, matched);
    }
  });

  hintBtn.addEventListener('click',function(){
    var ex=card._ex;
    openHint(card, ex);
  });

  similarBtn.addEventListener('click',function(){
    var ex=card._ex;
    var vi=(card._vi+1)%ex.qs.length;
    setCardQuestion(card,ex,vi);
    clearEditor(card);
  });

  resetBtn.addEventListener('click',function(){
    resetCardState(card);
    clearEditor(card);
  });

  card.querySelector('.opts').addEventListener('click',function(e){
    var btn=e.target.closest('.opt'); if(!btn)return;
    var v=card._v; var idx=parseInt(btn.getAttribute('data-opt'),10);
    var o=v.options[idx];
    openDiag(card,o,false);
  });

  card.addEventListener('click',function(e){
    var b=e.target.closest('.ansbtn'); if(!b)return;
    var key=b.getAttribute('data-key'); var n=b.getAttribute('data-n');
    var el=card.querySelector('#ans-'+key+'-'+n);
    if(el){el.classList.add('show'); b.style.display='none'; if(typeof MathJax!=='undefined'){try{MathJax.typesetPromise([el]).catch(function(){});}catch(x){}}}
  });
}

function showFeedback(card,msg,cls){
  var f=card.querySelector('.feedback');
  f.innerHTML=escapeHtml(msg);
  f.className='feedback '+(cls||'');
}

function renderOptions(card, matched){
  var v=card._v;
  var wrap=card.querySelector('.opts-wrap');
  var optsEl=card.querySelector('.opts');
  optsEl.innerHTML='';
  v.options.forEach(function(o,i){
    var oo=Object.assign({},o);
    if(matched && o===matched) oo.mark=true;
    optsEl.insertAdjacentHTML('beforeend', optionHTML(v,oo,i));
  });
  wrap.classList.add('show');
  if(typeof MathJax!=='undefined'){try{MathJax.typesetPromise([optsEl]).catch(function(){});}catch(e){}}
  if(matched){ openDiag(card, matched, false); }
}

function openDiag(card,o,isHint){
  var d=card.querySelector('.diag');
  var v=card._v;
  var conceptBlock='';
  if(o.correct){
    conceptBlock = o.concept ? conceptHTML(o.concept) : '';
    d.innerHTML='<div class="err">Ini jawaban yang benar.</div>'+conceptBlock;
  }else{
    conceptBlock = o.concept ? conceptHTML(o.concept) : '';
    d.innerHTML='<div class="err">Kesalahan: '+escapeHtml(o.text)+'</div>'
      +'<div class="diagsub">Materi yang perlu kamu perdalam:</div>'
      + conceptBlock;
  }
  d.className='diag show';
  wireAnsButtons(d, o.concept);
  if(typeof MathJax!=='undefined'){try{MathJax.typesetPromise([d]).catch(function(){});}catch(e){}}
}

function openHint(card, ex){
  var d=card.querySelector('.diag');
  var v=card._v;
  var hintHtml='';
  if(v.hint && v.hint.length){
    hintHtml='<div class="err">Petunjuk langkah untuk soal ini:</div><ol class="hintlist">'
      + v.hint.map(function(h){
          if(typeof h==='object' && h.sub){
            return '<li>'+h.title+'<ol class="sublist">'
              + h.sub.map(function(sb){ return '<li>'+sb+'</li>'; }).join('')
              + '</ol></li>';
          }
          return '<li>'+h+'</li>';
        }).join('')
      +'</ol>';
  }
  var blocks=ex.hintConcepts.map(function(k){return conceptHTML(k);}).join('');
  d.innerHTML=hintHtml
    + (blocks ? '<div class="diagsub">Aturan yang perlu kamu ingat:</div>'+blocks : '');
  d.className='diag show';
  // wire each concept block's answer buttons
  d.querySelectorAll('.ansbtn').forEach(function(ab){
    var mat=ab.closest('.material'); if(!mat) return;
    var title=mat.querySelector('.mtitle').textContent;
    var key=Object.keys(CONCEPTS).find(function(k){return CONCEPTS[k].title===title;});
    if(key) ab.setAttribute('data-key', key);
  });
  if(typeof MathJax!=='undefined'){try{MathJax.typesetPromise([d]).catch(function(){});}catch(e){}}
}

function wireAnsButtons(d, key){
  if(!key) return;
  d.querySelectorAll('.ansbtn').forEach(function(ab){ ab.setAttribute('data-key', key); });
}

/* ============================================================
   LAPIS 9 : inisialisasi
   ============================================================ */
function init(){
  if(window.__appInit) return; window.__appInit=true;
  // tabs
  var tabsEl=document.getElementById('tabs');
  EXERCISES.forEach(function(ex){
    var b=document.createElement('button');
    b.textContent=ex.label+' - '+ex.title;
    b.addEventListener('click',function(){
      document.querySelectorAll('nav.tabs button').forEach(function(x){x.classList.remove('cur');});
      b.classList.add('cur');
      document.getElementById('cards').querySelectorAll('.card').forEach(function(c){c.style.display='none';});
      var card=cardsById[ex.num]; if(card){card.style.display='block'; window.scrollTo({top:0,behavior:'smooth'});}
    });
    tabsEl.appendChild(b);
  });

  var cardsEl=document.getElementById('cards');
  EXERCISES.forEach(function(ex){
    var card=buildCard(ex);
    card.style.display='none';
    card._ex=ex;
    card._vi=0;
    cardsEl.appendChild(card);
    cardsById[ex.num]=card;
    // create MathQuill editor; jika tidak tersedia, pakai input teks biasa
    var edField=card.querySelector('.mq-editable');
    if(MQ && typeof MQ.MathField==='function'){
      try{
        var ed=MQ.MathField(edField,{});
        card.editor=ed;
      }catch(e){ card.editor=null; }
    }else{
      card.editor=null;
    }
    if(!card.editor){
      edField.style.display='none';
      var inp=document.createElement('input');
      inp.type='text'; inp.className='mq-editable fallback';
      inp.placeholder='Ketik jawaban (mis. 3 a^2 b^-3 c^4)';
      edField.parentNode.insertBefore(inp, edField.nextSibling);
      card.editor={
        mathquill:function(m,val){
          if(m==='latex'){
            if(val===undefined) return inp.value;
            inp.value=val; return;
          }
          if(m==='write'){ inp.value=String(val); return; }
        },
        latex:function(v){ if(v===undefined) return inp.value; inp.value=v; },
        cmd:function(){}, keystroke:function(){}, focus:function(){ inp.focus(); }, write:function(){}
      };
    }
    setCardQuestion(card,ex,0);
    bind(card);
  });

  // show first card
  var first=cardsById[EXERCISES[0].num];
  if(first) first.style.display='block';

  renderRefs();
}

document.addEventListener('DOMContentLoaded', init);
