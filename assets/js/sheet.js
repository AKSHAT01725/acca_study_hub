/* ACCA Study Hub - small spreadsheet answer grid (no external libraries).
   window.ASheet = { blank(), mount(el,data,opts), toText(data), isEmpty(data), calc(data) }
   data = { r:rows, c:columns, cells:{ "A1":"raw text or =formula" } }          */
(function(root){
'use strict';
var COLS='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function colName(i){var s='';i++;while(i>0){var m=(i-1)%26;s=COLS[m]+s;i=Math.floor((i-1)/26)}return s}
function colIdx(s){var n=0;for(var i=0;i<s.length;i++)n=n*26+(s.charCodeAt(i)-64);return n-1}
var MAXR=1000,MAXC=26;
function blank(){return{r:500,c:10,cells:{}}}
function norm(d){d=d||blank();d.r=Math.max(5,Math.min(MAXR,d.r|0||500));d.c=Math.max(2,Math.min(MAXC,d.c|0||10));d.cells=d.cells||{};return d}

/* ---------- dates, text helpers ---------- */
function XD(s){return{__d:1,s:s}}
var EPOCH=Date.UTC(1899,11,30);
var MN=['january','february','march','april','may','june','july','august','september','october','november','december'];
var DN=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
function ymdToSerial(y,m,d){return Math.round((Date.UTC(y,m-1,d)-EPOCH)/864e5)}
function serialToYmd(s){var t=new Date(EPOCH+Math.floor(s)*864e5);return{y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate(),w:t.getUTCDay()}}
function monIdx(n){n=n.toLowerCase();if(n.length<3)return 0;for(var i=0;i<12;i++)if(MN[i].indexOf(n)===0)return i+1;return 0}
function validYmd(y,m,d){if(m<1||m>12||d<1||d>31)return false;var t=new Date(Date.UTC(y,m-1,d));return t.getUTCMonth()===m-1&&t.getUTCDate()===d}
function p2(n){return (n<10?'0':'')+n}
function parseDateText(s,strict){
  s=String(s).trim();var m,y,mo,d;
  if((m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))){y=+m[1];mo=+m[2];d=+m[3]}
  else if((m=/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2})$/.exec(s))){if(strict&&m[3].length<4)return null;d=+m[1];mo=+m[2];y=+m[3];if(y<100)y+=y<30?2000:1900}
  else if((m=/^(\d{1,2})[\- ]([A-Za-z]{3,9})[\- ,]+(\d{4}|\d{2})$/.exec(s))){mo=monIdx(m[2]);if(!mo)return null;if(strict&&m[3].length<4)return null;d=+m[1];y=+m[3];if(y<100)y+=y<30?2000:1900}
  else return null;
  return validYmd(y,mo,d)?ymdToSerial(y,mo,d):null}
function fmtDate(s){var t=serialToYmd(s),o=p2(t.d)+'-'+p2(t.m)+'-'+t.y,fr=s-Math.floor(s);
  if(fr>1e-9){var sec=Math.round(fr*86400);o+=' '+p2(Math.floor(sec/3600)%24)+':'+p2(Math.floor(sec/60)%60)}return o}
function toStr(v){if(Array.isArray(v))v=v[0];if(v==null)return '';if(v.__d)return v.p?String(v.s):fmtDate(v.s);if(typeof v==='boolean')return v?'TRUE':'FALSE';if(typeof v==='number')return String(+v.toPrecision(15));return String(v)}
function isN(v){return typeof v==='number'||!!(v&&v.__d)}
function nv(v){return v&&v.__d?v.s:v}
function wild(p){return new RegExp('^'+p.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.')+'$','i')}
function timeFrac(s){var m=/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec(String(s).trim());if(!m)return null;var h=+m[1];if(m[4]){h=h%12+(/pm/i.test(m[4])?12:0)}return (h*3600+(+m[2])*60+(+m[3]||0))/86400}
function fmtText(v,f,num){
  f=toStr(f);if(/^general$/i.test(f))return toStr(v);
  var bare=f.replace(/"[^"]*"/g,'').replace(/\\./g,'');
  if(/[dmyhs]/i.test(bare)){
    var n=num(v),parts=[],m,re=/"([^"]*)"|yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|AM\/PM|A\/P|\\.|./gi;
    while((m=re.exec(f)))parts.push(m[0]);
    var t=serialToYmd(n),sec=Math.round((n-Math.floor(n))*86400),H=Math.floor(sec/3600)%24,Mi=Math.floor(sec/60)%60,S=sec%60,ampm=/AM\/PM|A\/P/i.test(f);
    function nb(i,dir){for(i+=dir;i>=0&&i<parts.length;i+=dir){var q=parts[i].toLowerCase();if(/^[a-z]/.test(q)&&q!=='am/pm'&&q!=='a/p')return q;if(/^[^a-z:\s]/.test(q)&&q.length===1&&q!==':')return ''}return ''}
    return parts.map(function(p,i){var q=p.toLowerCase();
      switch(q){case 'yyyy':return String(t.y);case 'yy':return p2(t.y%100);
        case 'mmmm':return MN[t.m-1].replace(/^./,function(x){return x.toUpperCase()});case 'mmm':return MN[t.m-1].slice(0,3).replace(/^./,function(x){return x.toUpperCase()});
        case 'mm':case 'm':{var mins=/^h/.test(nb(i,-1))||/^s/.test(nb(i,1));var val=mins?Mi:t.m;return q==='mm'?p2(val):String(val)}
        case 'dddd':return DN[t.w].replace(/^./,function(x){return x.toUpperCase()});case 'ddd':return DN[t.w].slice(0,3).replace(/^./,function(x){return x.toUpperCase()});
        case 'dd':return p2(t.d);case 'd':return String(t.d);
        case 'hh':return p2(ampm?(H%12||12):H);case 'h':return String(ampm?(H%12||12):H);
        case 'ss':return p2(S);case 's':return String(S);
        case 'am/pm':return H<12?'AM':'PM';case 'a/p':return H<12?'A':'P'}
      if(p.charAt(0)==='"')return m=p.slice(1,-1);if(p.charAt(0)==='\\')return p.slice(1);return p}).join('')}
  var cm=/[#0][#0,]*(?:\.[#0]*)?%?/.exec(f);
  if(!cm)return f.replace(/"/g,'');
  var core=cm[0],pre=f.slice(0,cm.index).replace(/["\\]/g,''),post=f.slice(cm.index+core.length).replace(/["\\]/g,'');
  var sp=core.replace('%','').split('.'),dec=(sp[1]||'').length,thou=/,/.test(sp[0]),pct=/%/.test(f),intMin=(sp[0].match(/0/g)||[]).length;
  var x=num(v)*(pct?100:1),neg=x<0,ax=Math.abs(x),pw=Math.pow(10,dec),r=Math.round(ax*pw+1e-9)/pw,s=r.toFixed(dec),ip=s.split('.')[0],fp=s.split('.')[1]||'';
  if(neg&&r===0)neg=false;
  while(ip.length<intMin)ip='0'+ip;if(intMin===0&&ip==='0'&&dec>0)ip='';
  if(thou)ip=ip.replace(/\B(?=(\d{3})+(?!\d))/g,',');
  return (neg?'-':'')+pre+ip+(dec?'.'+fp:'')+(pct?'%':'')+post}

/* ---------- formula engine ---------- */
var REFFN={ROW:1,COLUMN:1,CELL:1,FORMULATEXT:1,ISBLANK:1};
var TOL={IF:1,IFS:1,IFERROR:1,IFNA:1,ISERROR:1,ISNA:1,ISNUMBER:1,ISTEXT:1,ISBLANK:1,TYPE:1,AGGREGATE:1,COUNT:1,COUNTA:1,COUNTBLANK:1,CHOOSE:1,XLOOKUP:1,VLOOKUP:1,HLOOKUP:1,MATCH:1,INDEX:1,NOT:0};
function tokenize(s){
  s=s.replace(/[\u201C\u201D]/g,'"');
  var t=[],i=0,m;
  while(i<s.length){
    var ch=s[i];
    if(/\s/.test(ch)){i++;continue}
    if(ch==='"'){var j=i+1,str='';for(;;){if(j>=s.length)throw new Error('#ERR');if(s[j]==='"'){if(s[j+1]==='"'){str+='"';j+=2;continue}break}str+=s[j++]}t.push({t:'s',v:str});i=j+1;continue}
    if((m=/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)))){t.push({t:'n',v:parseFloat(m[0])});i+=m[0].length;continue}
    if((m=/^\$?([A-Za-z]{1,2})\$?(\d+)(?::\$?([A-Za-z]{1,2})\$?(\d+))?/.exec(s.slice(i)))&&!/^[A-Za-z(]/.test(s.slice(i+m[0].length))){
      if(m[3]){t.push({t:'rng',a:[colIdx(m[1].toUpperCase()),+m[2]-1],b:[colIdx(m[3].toUpperCase()),+m[4]-1]})}
      else t.push({t:'ref',c:colIdx(m[1].toUpperCase()),r:+m[2]-1});
      i+=m[0].length;continue}
    if((m=/^[A-Za-z_][A-Za-z0-9_.]*/.exec(s.slice(i)))){var u=m[0].toUpperCase();
      if((u==='TRUE'||u==='FALSE')&&s[i+m[0].length]!=='(')t.push({t:'b',v:u==='TRUE'});else t.push({t:'f',v:u});i+=m[0].length;continue}
    var two=s.substr(i,2);
    if(two==='<>'||two==='<='||two==='>='){t.push({t:'o',v:two});i+=2;continue}
    if('+-*/^&=<>%(),'.indexOf(ch)>=0){t.push({t:'o',v:ch});i++;continue}
    throw new Error('#ERR');
  }
  return t;
}
function Engine(d,nospill){
  var memo={},busy={},cur=null,SP=null;
  function raw(c,r){return d.cells[colName(c)+(r+1)]}
  function spillMap(){
    if(SP)return SP;SP={};if(nospill)return SP;
    var E0=Engine(d,true),k,x,m;
    for(k in d.cells){x=d.cells[k];if(typeof x!=='string'||x.charAt(0)!=='=')continue;
      if(!/TRANSPOSE\s*\(|^=\s*\$?[A-Za-z]{1,2}\$?\d+:\$?[A-Za-z]{1,2}\$?\d+\s*$/i.test(x))continue;
      m=/^([A-Z]+)(\d+)$/.exec(k);if(!m)continue;
      var c0=colIdx(m[1]),r0=+m[2]-1,v=E0.array(c0,r0);
      if(Array.isArray(v)&&v.length>1){var cols=v.cols||1;
        for(var i=1;i<v.length;i++){var cc=c0+i%cols,rr=r0+Math.floor(i/cols);if(cc>=26||rr>=1000)continue;
          var ex=d.cells[colName(cc)+(rr+1)];if(ex!=null&&String(ex)!=='')continue;SP[cc+','+rr]=v[i]}}}
    return SP}
  function cell(c,r){
    var k=c+','+r;if(k in memo)return memo[k];
    if(busy[k])throw new Error('#CIRC');
    busy[k]=1;var v,pc=cur;cur={c:c,r:r};
    try{var x=raw(c,r);
      if(x==null||x===''){var sp=spillMap()[k];v=sp===undefined?'':sp;if(v&&v.__e)throw new Error(v.__e)}
      else v=evalRaw(x)}
    finally{delete busy[k];cur=pc}
    memo[k]=v;return v}
  function evalRaw(x){
    x=String(x);
    if(x[0]==='='){return run(x.slice(1))}
    var n=x.replace(/,/g,'').trim();
    if(/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(n))return parseFloat(n);
    if(/^\(\s*[\d,]+\.?\d*\s*\)$/.test(x.trim()))return -parseFloat(x.replace(/[(),\s]/g,''));
    if(/^[+-]?(\d+\.?\d*|\.\d+)%$/.test(n))return parseFloat(n)/100;
    var dt=parseDateText(x,true);if(dt!=null)return XD(dt);
    return x}
  function num(v){
    if(Array.isArray(v))v=v[0];
    if(v==null||v==='')return 0;if(typeof v==='number')return v;if(typeof v==='boolean')return v?1:0;
    if(v.__d)return v.s;if(v.__e)throw new Error(v.__e);
    var s=String(v).replace(/,/g,'').trim();
    if(/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s))return parseFloat(s);
    if(/^[+-]?(\d+\.?\d*|\.\d+)%$/.test(s))return parseFloat(s)/100;
    var dt=parseDateText(s);if(dt!=null)return dt;
    throw new Error('#VALUE')}
  function flat(args){var o=[];args.forEach(function(a){if(Array.isArray(a))a.forEach(function(x){o.push(x)});else o.push(a)});return o}
  function nums(args){return flat(args).filter(isN).map(nv)}
  function S(v){return toStr(v)}
  function cvn(v){return typeof v==='boolean'?(v?1:0):nv(v)}
  function truthy(v){if(v&&v.__e)throw new Error(v.__e);return !!num(v)}
  function eqv(a,b){var an=isN(a)||typeof a==='boolean',bn=isN(b)||typeof b==='boolean';
    if(a&&a.__e)return false;if(an||bn)return an&&bn&&cvn(a)===cvn(b);
    var sa=toStr(a),sb=toStr(b);if(/[*?]/.test(sb))return wild(sb).test(sa);return sa.toLowerCase()===sb.toLowerCase()}
  function cmpv(a,b){var an=isN(a)||typeof a==='boolean',bn=isN(b)||typeof b==='boolean';
    if(an&&bn)return cvn(a)-cvn(b);if(an)return -1;if(bn)return 1;
    var x=toStr(a).toLowerCase(),y=toStr(b).toLowerCase();return x<y?-1:x>y?1:0}
  function crit(c){
    if(Array.isArray(c))c=c[0];
    if(isN(c)){var n=nv(c);return function(v){return isN(v)&&nv(v)===n}}
    if(typeof c==='boolean')return function(v){return v===c};
    var s=String(c==null?'':c),m=/^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(s),op=m[1]||'=',rhs=m[2];
    if(rhs!==''&&isNumStr(rhs)){var x=parseFloat(rhs.replace(/,/g,''));
      return function(v){var vn=isN(v);
        if(op==='=')return (vn&&nv(v)===x)||(!vn&&typeof v==='string'&&v.trim()===rhs.trim());
        if(op==='<>')return !(vn&&nv(v)===x);
        if(!vn)return false;var y=nv(v);return op==='<'?y<x:op==='>'?y>x:op==='<='?y<=x:y>=x}}
    var dt=rhs===''?null:parseDateText(rhs,true);
    if(dt!=null&&op!=='='&&op!=='<>'){return function(v){if(!isN(v))return false;var y=nv(v);return op==='<'?y<dt:op==='>'?y>dt:op==='<='?y<=dt:y>=dt}}
    var re=wild(rhs);
    return function(v){var t=(v&&v.__e)?'':toStr(v);
      if(op==='=')return rhs===''?(v===''||v==null):re.test(t);
      if(op==='<>')return rhs===''?!(v===''||v==null):!re.test(t);
      if(isN(v))return false;var a=t.toLowerCase(),b=rhs.toLowerCase();
      return op==='<'?a<b:op==='>'?a>b:op==='<='?a<=b:a>=b}}
  function isNumStr(x){return /^\s*[+-]?(\d[\d,]*\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(x)}
  function dArg(v){if(Array.isArray(v))v=v[0];if(v&&v.__d)return v.s;if(v===''||v==null)return 0;if(typeof v==='number')return v;if(typeof v==='boolean')return v?1:0;
    if(v.__e)throw new Error(v.__e);var dt=parseDateText(v);if(dt!=null)return dt;var tf=timeFrac(v);if(tf!=null)return tf;return num(v)}
  function holidays(h){return flat(h==null?[]:[h]).filter(function(x){return x!==''&&!(x&&x.__e)}).map(function(x){return Math.floor(dArg(x))})}
  function isWork(s,H){var w=serialToYmd(s).w;return w!==0&&w!==6&&H.indexOf(s)<0}
  function shp(v){if(Array.isArray(v))return v;var o=[v];o.rows=1;o.cols=1;return o}
  function rd(a){if(a&&a.__ref){var x=a.__ref;return x.t==='ref'?{c:x.c,r:x.r}:{c:Math.min(x.a[0],x.b[0]),r:Math.min(x.a[1],x.b[1])}}return null}
  function rnd(x,dg,mode){var p=Math.pow(10,dg),s=x<0?-1:1,a=Math.abs(x)*p;
    a=mode==='up'?Math.ceil(a-1e-9):mode==='down'?Math.floor(a+1e-9):Math.round(a+1e-9);return s*a/p}
  function nearInt(q){var r=Math.round(q);return Math.abs(q-r)<1e-9?r:q}
  function ymdDiff(a,b,u){
    if(a>b)throw new Error('#NUM');var A=serialToYmd(a),B=serialToYmd(b);
    var yf=B.y-A.y-((B.m<A.m||(B.m===A.m&&B.d<A.d))?1:0),mf=(B.y-A.y)*12+(B.m-A.m)-(B.d<A.d?1:0);
    switch(u){case 'Y':return yf;case 'M':return mf;case 'D':return b-a;case 'YM':return mf%12;
      case 'MD':return B.d>=A.d?B.d-A.d:new Date(Date.UTC(B.y,B.m-1,0)).getUTCDate()-A.d+B.d;
      case 'YD':var sd=ymdToSerial(B.y,A.m,A.d);if(sd>b)sd=ymdToSerial(B.y-1,A.m,A.d);return b-sd}
    throw new Error('#NUM')}
  function bt(o){return Math.round(o*1e12)/1e12}
  var FN={
    SUM:function(a){return nums(a).reduce(function(s,x){return s+x},0)},
    AVERAGE:function(a){var n=nums(a);if(!n.length)throw new Error('#DIV/0!');return n.reduce(function(s,x){return s+x},0)/n.length},
    MIN:function(a){var n=nums(a);return n.length?Math.min.apply(null,n):0},
    MAX:function(a){var n=nums(a);return n.length?Math.max.apply(null,n):0},
    COUNT:function(a){return nums(a).length},
    COUNTA:function(a){return flat(a).filter(function(v){return v!==''&&v!=null}).length},
    COUNTBLANK:function(a){return flat(a).filter(function(v){return v===''||v==null}).length},
    PRODUCT:function(a){return nums(a).reduce(function(s,x){return s*x},1)},
    MEDIAN:function(a){var n=nums(a).sort(function(x,y){return x-y});if(!n.length)throw new Error('#NUM');var h=n.length>>1;return n.length%2?n[h]:(n[h-1]+n[h])/2},
    ABS:function(a){return Math.abs(num(a[0]))},
    ROUND:function(a){return rnd(num(a[0]),a[1]==null?0:num(a[1]))},
    ROUNDUP:function(a){return rnd(num(a[0]),a[1]==null?0:num(a[1]),'up')},
    ROUNDDOWN:function(a){return rnd(num(a[0]),a[1]==null?0:num(a[1]),'down')},
    INT:function(a){return Math.floor(num(a[0]))},
    MOD:function(a){var x=num(a[0]),y=num(a[1]);if(y===0)throw new Error('#DIV/0!');return bt(x-y*Math.floor(x/y))},
    SQRT:function(a){var x=num(a[0]);if(x<0)throw new Error('#NUM');return Math.sqrt(x)},
    POWER:function(a){return Math.pow(num(a[0]),num(a[1]))},
    QUOTIENT:function(a){var y=num(a[1]);if(y===0)throw new Error('#DIV/0!');return Math.trunc(num(a[0])/y)},
    CEILING:function(a){var x=num(a[0]),g=a.length>1?num(a[1]):1;if(g===0)return 0;if(x>0&&g<0)throw new Error('#NUM');return bt(Math.ceil(nearInt(x/g))*g)},
    FLOOR:function(a){var x=num(a[0]),g=a.length>1?num(a[1]):1;if(g===0)throw new Error('#DIV/0!');if(x>0&&g<0)throw new Error('#NUM');return bt(Math.floor(nearInt(x/g))*g)},
    MROUND:function(a){var x=num(a[0]),m=num(a[1]);if(m===0)return 0;if(x!==0&&(x<0)!==(m<0))throw new Error('#NUM');return bt(Math.round(Math.abs(x/m)+1e-9)*Math.abs(m)*(m<0?-1:1))},
    NPV:function(a){var r=num(a[0]),cf=nums(a.slice(1)),s=0;cf.forEach(function(x,i){s+=x/Math.pow(1+r,i+1)});return s},
    IF:function(a){if(a[0]&&a[0].__e)return a[0];return truthy(a[0])?(a.length>1?a[1]:true):(a.length>2?a[2]:false)},
    AND:function(a){var v=flat(a).filter(function(x){return isN(x)||typeof x==='boolean'});if(!v.length)throw new Error('#VALUE');return v.every(function(x){return cvn(x)})},
    OR:function(a){var v=flat(a).filter(function(x){return isN(x)||typeof x==='boolean'});if(!v.length)throw new Error('#VALUE');return v.some(function(x){return cvn(x)})},
    NOT:function(a){return !truthy(a[0])},
    TRUE:function(){return true},FALSE:function(){return false},
    IFERROR:function(a){return (a[0]&&a[0].__e)?a[1]:a[0]},
    IFNA:function(a){return (a[0]&&a[0].__e==='#N/A')?a[1]:a[0]},
    IFS:function(a){if(a.length%2)throw new Error('#ERR');for(var i=0;i<a.length;i+=2){if(a[i]&&a[i].__e)return a[i];if(truthy(a[i]))return a[i+1]}throw new Error('#N/A')},
    SUMIF:function(a){var R=flat([a[0]]),C=crit(a[1]),X=a.length>2?flat([a[2]]):R,s=0;for(var i=0;i<R.length;i++)if(C(R[i])&&isN(X[i]))s+=nv(X[i]);return s},
    COUNTIF:function(a){var R=flat([a[0]]),C=crit(a[1]);return R.filter(function(v){return C(v)}).length},
    AVERAGEIF:function(a){var R=flat([a[0]]),C=crit(a[1]),X=a.length>2?flat([a[2]]):R,s=0,n=0;for(var i=0;i<R.length;i++)if(C(R[i])&&isN(X[i])){s+=nv(X[i]);n++}if(!n)throw new Error('#DIV/0!');return s/n},
    SUMIFS:function(a){return multi(a,0,1,function(X,ok){var s=0;for(var i=0;i<X.length;i++)if(ok(i)&&isN(X[i]))s+=nv(X[i]);return s})},
    AVERAGEIFS:function(a){return multi(a,0,1,function(X,ok){var s=0,n=0;for(var i=0;i<X.length;i++)if(ok(i)&&isN(X[i])){s+=nv(X[i]);n++}if(!n)throw new Error('#DIV/0!');return s/n})},
    COUNTIFS:function(a){return multi(a,-1,0,function(X,ok,L){var n=0;for(var i=0;i<L;i++)if(ok(i))n++;return n})},
    SUMPRODUCT:function(a){var L=a.map(function(x){return flat([x])}),n=L[0].length,s=0;
      L.forEach(function(x){if(x.length!==n)throw new Error('#VALUE')});
      for(var i=0;i<n;i++){var p=1;L.forEach(function(x){p*=isN(x[i])?nv(x[i]):0});s+=p}return s},
    SUBTOTAL:function(a){var f=num(a[0]);if(f>100)f-=100;return aggr(f,a.slice(1))},
    AGGREGATE:function(a){return aggr(num(a[0]),a.slice(2))},
    LEN:function(a){return S(a[0]).length},
    LEFT:function(a){var n=a.length>1?num(a[1]):1;if(n<0)throw new Error('#VALUE');return S(a[0]).slice(0,n)},
    RIGHT:function(a){var n=a.length>1?num(a[1]):1;if(n<0)throw new Error('#VALUE');var s=S(a[0]);return n?s.slice(-n):''},
    MID:function(a){var st=num(a[1]),n=num(a[2]);if(st<1||n<0)throw new Error('#VALUE');return S(a[0]).substr(st-1,n)},
    TRIM:function(a){return S(a[0]).replace(/^ +| +$/g,'').replace(/ {2,}/g,' ')},
    UPPER:function(a){return S(a[0]).toUpperCase()},
    LOWER:function(a){return S(a[0]).toLowerCase()},
    PROPER:function(a){return S(a[0]).toLowerCase().replace(/(^|[^A-Za-z])([A-Za-z])/g,function(m,x,y){return x+y.toUpperCase()})},
    CONCAT:function(a){return flat(a).map(S).join('')},
    CONCATENATE:function(a){return flat(a).map(S).join('')},
    TEXT:function(a){return fmtText(a[0],a[1],num)},
    SUBSTITUTE:function(a){var s=S(a[0]),o=S(a[1]),n=S(a[2]);if(o==='')return s;
      if(a.length>3){var k=num(a[3]),i=-1,c=0;if(k<1)throw new Error('#VALUE');while(c<k){i=s.indexOf(o,i+1);if(i<0)return s;c++}return s.slice(0,i)+n+s.slice(i+o.length)}
      return s.split(o).join(n)},
    FIND:function(a){var f=S(a[0]),w=S(a[1]),st=a.length>2?num(a[2]):1;if(st<1||st>w.length+1)throw new Error('#VALUE');var i=w.indexOf(f,st-1);if(i<0)throw new Error('#VALUE');return i+1},
    SEARCH:function(a){var f=S(a[0]),w=S(a[1]),st=a.length>2?num(a[2]):1;if(st<1||st>w.length+1)throw new Error('#VALUE');
      var re=new RegExp(f.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'[\\s\\S]*').replace(/\?/g,'[\\s\\S]'),'i'),m=re.exec(w.slice(st-1));if(!m)throw new Error('#VALUE');return m.index+st},
    REPLACE:function(a){var s=S(a[0]),st=num(a[1]),n=num(a[2]);if(st<1||n<0)throw new Error('#VALUE');return s.slice(0,st-1)+S(a[3])+s.slice(st-1+n)},
    CLEAN:function(a){return S(a[0]).replace(/[\x00-\x1f]/g,'')},
    EXACT:function(a){return S(a[0])===S(a[1])},
    TEXTJOIN:function(a){var ig=truthy(a[1]),v=flat(a.slice(2));if(ig)v=v.filter(function(x){return x!==''&&x!=null});return v.map(S).join(S(a[0]))},
    REPT:function(a){var n=num(a[1]),s=S(a[0]);if(n<0||s.length*n>32767)throw new Error('#VALUE');return new Array(Math.floor(n)+1).join(s)},
    VALUE:function(a){var v=a[0];if(isN(v))return nv(v);if(typeof v==='boolean')throw new Error('#VALUE');var s=S(v).trim();if(s==='')return 0;
      if(/^\(\s*[\d,]+\.?\d*\s*\)$/.test(s))return -parseFloat(s.replace(/[(),\s]/g,''));
      var tf=timeFrac(s);if(tf!=null)return tf;return num(s)},
    CHAR:function(a){var n=Math.floor(num(a[0]));if(n<1||n>255)throw new Error('#VALUE');return String.fromCharCode(n)},
    TODAY:function(){var n=new Date();return XD(ymdToSerial(n.getFullYear(),n.getMonth()+1,n.getDate()))},
    NOW:function(){var n=new Date();return XD(ymdToSerial(n.getFullYear(),n.getMonth()+1,n.getDate())+(n.getHours()*3600+n.getMinutes()*60+n.getSeconds())/86400)},
    DAY:function(a){return serialToYmd(dArg(a[0])).d},
    MONTH:function(a){return serialToYmd(dArg(a[0])).m},
    YEAR:function(a){return {__d:1,s:serialToYmd(dArg(a[0])).y,p:1}},
    DATE:function(a){var y=Math.floor(num(a[0])),m=Math.floor(num(a[1])),d=Math.floor(num(a[2]));if(y<0||y>9999)throw new Error('#NUM');if(y<1900)y+=1900;return XD(ymdToSerial(y,m,d))},
    DATEDIF:function(a){return ymdDiff(Math.floor(dArg(a[0])),Math.floor(dArg(a[1])),S(a[2]).toUpperCase())},
    WEEKDAY:function(a){var w=serialToYmd(dArg(a[0])).w,t=a.length>1?num(a[1]):1;if(t===1)return w+1;if(t===2)return (w+6)%7+1;if(t===3)return (w+6)%7;throw new Error('#NUM')},
    EOMONTH:function(a){var t=serialToYmd(dArg(a[0])),mo=Math.trunc(num(a[1]));return XD(Math.round((Date.UTC(t.y,t.m-1+mo+1,0)-EPOCH)/864e5))},
    NETWORKDAYS:function(a){var s=Math.floor(dArg(a[0])),e=Math.floor(dArg(a[1])),H=holidays(a[2]),sg=s<=e?1:-1,n=0,lo=Math.min(s,e),hi=Math.max(s,e);if(hi-lo>200000)throw new Error('#NUM');for(var x=lo;x<=hi;x++)if(isWork(x,H))n++;return n*sg},
    WORKDAY:function(a){var s=Math.floor(dArg(a[0])),n=Math.trunc(num(a[1])),H=holidays(a[2]),st=n<0?-1:1;n=Math.abs(n);if(n>100000)throw new Error('#NUM');while(n>0){s+=st;if(isWork(s,H))n--}return XD(s)},
    HOUR:function(a){var x=dArg(a[0]);return Math.floor(Math.round((x-Math.floor(x))*86400)/3600)%24},
    MINUTE:function(a){var x=dArg(a[0]);return Math.floor(Math.round((x-Math.floor(x))*86400)/60)%60},
    SECOND:function(a){var x=dArg(a[0]);return Math.round((x-Math.floor(x))*86400)%60},
    DAYS:function(a){return Math.floor(dArg(a[0]))-Math.floor(dArg(a[1]))},
    VLOOKUP:function(a){var T=shp(a[1]),ci=Math.floor(num(a[2])),ap=a.length>3?truthy(a[3]):true,cols=T.cols,rows=T.rows;if(ci<1)throw new Error('#VALUE');if(ci>cols)throw new Error('#REF');
      var i,best=-1;for(i=0;i<rows;i++){var k=T[i*cols];if(ap){if((isN(k)!==isN(a[0])))continue;if(cmpv(k,a[0])<=0)best=i;else break}else if(eqv(k,a[0])){best=i;break}}
      if(best<0)throw new Error('#N/A');return T[best*cols+ci-1]},
    HLOOKUP:function(a){var T=shp(a[1]),ri=Math.floor(num(a[2])),ap=a.length>3?truthy(a[3]):true,cols=T.cols,rows=T.rows;if(ri<1)throw new Error('#VALUE');if(ri>rows)throw new Error('#REF');
      var j,best=-1;for(j=0;j<cols;j++){var k=T[j];if(ap){if((isN(k)!==isN(a[0])))continue;if(cmpv(k,a[0])<=0)best=j;else break}else if(eqv(k,a[0])){best=j;break}}
      if(best<0)throw new Error('#N/A');return T[(ri-1)*cols+best]},
    XLOOKUP:function(a){var L=flat([a[1]]),R=shp(a[2]),mm=a.length>4&&a[4]!==''?num(a[4]):0,sm=a.length>5&&a[5]!==''?num(a[5]):1,i,idx=-1,v=a[0];
      function wk(x){return mm===2?(typeof v==='string'&&/[*?]/.test(v)?wild(v).test(toStr(x)):eqv(x,v)):eqv(x,String(v)===v&&/[*?]/.test(v)?v.replace(/[*?]/g,'~'):v)}
      var order=[];for(i=0;i<L.length;i++)order.push(i);if(sm<0)order.reverse();
      for(var q=0;q<order.length;q++){i=order[q];if(mm===2?wk(L[i]):(isN(L[i])===isN(v)&&!(L[i]&&L[i].__e)&&cmpv(L[i],v)===0)){idx=i;break}}
      if(idx<0&&(mm===-1||mm===1)){for(i=0;i<L.length;i++){var x=L[i];if(x&&x.__e||isN(x)!==isN(v))continue;var c=cmpv(x,v);
        if(mm===-1&&c<0&&(idx<0||cmpv(x,L[idx])>0))idx=i;if(mm===1&&c>0&&(idx<0||cmpv(x,L[idx])<0))idx=i}}
      if(idx<0){if(a.length>3&&a[3]!==undefined)return a[3];throw new Error('#N/A')}
      var cols=R.cols||1;if(R.rows>1&&cols>1&&L.cols===1)return R[idx*cols];
      return R[idx]},
    INDEX:function(a){var T=shp(a[0]),r=a.length>1?Math.floor(num(a[1])):1,c=a.length>2?Math.floor(num(a[2])):1,rows=T.rows,cols=T.cols;
      if(a.length===2&&rows===1&&cols>1){c=r;r=1}
      if(r<1||c<1||r>rows||c>cols)throw new Error('#REF');return T[(r-1)*cols+c-1]},
    MATCH:function(a){var L=flat([a[1]]),t=a.length>2?num(a[2]):1,v=a[0],i,best=-1;
      if(t===0){for(i=0;i<L.length;i++)if(eqv(L[i],v)){best=i;break}}
      else if(t>0){for(i=0;i<L.length;i++){if(isN(L[i])!==isN(v)||(L[i]&&L[i].__e))continue;if(cmpv(L[i],v)<=0)best=i;else break}}
      else{for(i=0;i<L.length;i++){if(isN(L[i])!==isN(v)||(L[i]&&L[i].__e))continue;if(cmpv(L[i],v)>=0)best=i;else break}}
      if(best<0)throw new Error('#N/A');return best+1},
    CHOOSE:function(a){var i=Math.floor(num(a[0]));if(i<1||i>=a.length)throw new Error('#VALUE');return a[i]},
    ROW:function(a){var o=a.length?rd(a[0]):cur;if(!o)throw new Error('#VALUE');return o.r+1},
    COLUMN:function(a){var o=a.length?rd(a[0]):cur;if(!o)throw new Error('#VALUE');return o.c+1},
    ROWS:function(a){return shp(a[0]).rows},
    COLUMNS:function(a){return shp(a[0]).cols},
    ISBLANK:function(a){var o=rd(a[0]);if(o){var x=raw(o.c,o.r);return x==null||x===''}return a[0]===''||a[0]==null},
    ISNUMBER:function(a){return isN(a[0])},
    ISTEXT:function(a){return typeof a[0]==='string'&&a[0]!==''},
    ISERROR:function(a){return !!(a[0]&&a[0].__e)},
    ISNA:function(a){return !!(a[0]&&a[0].__e==='#N/A')},
    NA:function(){throw new Error('#N/A')},
    TYPE:function(a){var v=a[0];if(v&&v.__e)return 16;if(Array.isArray(v))return 64;if(isN(v)||v==='')return 1;if(typeof v==='boolean')return 4;return 2},
    CELL:function(a){var ty=S(a[0]).toLowerCase(),o=rd(a[1])||cur;if(!o)throw new Error('#VALUE');
      switch(ty){case 'address':return '$'+colName(o.c)+'$'+(o.r+1);case 'row':return o.r+1;case 'col':return o.c+1;
        case 'contents':return cell(o.c,o.r);case 'type':{var x=raw(o.c,o.r);return (x==null||x==='')?'b':(isN(cell(o.c,o.r))?'v':'l')}}
      throw new Error('#VALUE')},
    FORMULATEXT:function(a){var o=rd(a[0]);if(!o)throw new Error('#N/A');var x=raw(o.c,o.r);if(typeof x==='string'&&x.charAt(0)==='=')return x;throw new Error('#N/A')},
    TRANSPOSE:function(a){var T=shp(a[0]),o=[],r,c;for(c=0;c<T.cols;c++)for(r=0;r<T.rows;r++)o.push(T[r*T.cols+c]);o.rows=T.cols;o.cols=T.rows;return o}
  };
  function aggr(f,rest){var m={1:'AVERAGE',2:'COUNT',3:'COUNTA',4:'MAX',5:'MIN',6:'PRODUCT',9:'SUM',12:'MEDIAN'}[f];if(!m)throw new Error('#VALUE');return FN[m](rest)}
  function multi(a,si,p0,fin){ /* si: index of sum range (-1 none); p0: first criteria pair index */
    var X=si>=0?flat([a[si]]):null,pairs=[],i;
    for(i=p0;i+1<a.length;i+=2)pairs.push({R:flat([a[i]]),C:crit(a[i+1])});
    if(!pairs.length)throw new Error('#VALUE');
    var L=pairs[0].R.length;pairs.forEach(function(p){if(p.R.length!==L)throw new Error('#VALUE')});
    if(X&&X.length!==L)throw new Error('#VALUE');
    return fin(X||[],function(k){return pairs.every(function(p){return p.C(p.R[k])})},L)}
  function run(src,keep){
    var t=tokenize(src),p=0;
    function pk(){return t[p]}
    function op(v){var x=t[p];if(x&&x.t==='o'&&x.v===v){p++;return true}return false}
    function cmp(){
      var l=cat();
      for(;;){var x=pk();
        if(x&&x.t==='o'&&['=','<>','<','>','<=','>='].indexOf(x.v)>=0){p++;var r=cat(),a=Array.isArray(l)?l[0]:l,b=Array.isArray(r)?r[0]:r;
          if(a&&a.__e)throw new Error(a.__e);if(b&&b.__e)throw new Error(b.__e);
          var an=isN(a)||typeof a==='boolean',bn=isN(b)||typeof b==='boolean';
          if(an&&bn){a=cvn(a);b=cvn(b)}else if(an&&b===''){a=cvn(a);b=0}else if(bn&&a===''){b=cvn(b);a=0}else{a=toStr(a).toLowerCase();b=toStr(b).toLowerCase()}
          l=({'=':a===b,'<>':a!==b,'<':a<b,'>':a>b,'<=':a<=b,'>=':a>=b})[x.v]}
        else return l}}
    function cat(){var l=add();while(op('&')){l=toStr(l)+toStr(add())}return l}
    function addv(a,b,sg){var ad=a&&a.__d&&!a.p,bd=b&&b.__d&&!b.p,res=num(a)+sg*num(b);if((ad&&!bd)||(bd&&!ad&&sg===1))return XD(res);return res}
    function add(){var l=mul();for(;;){if(op('+'))l=addv(l,mul(),1);else if(op('-'))l=addv(l,mul(),-1);else return l}}
    function mul(){var l=pow();for(;;){if(op('*'))l=num(l)*num(pow());else if(op('/')){var d2=num(pow());if(d2===0)throw new Error('#DIV/0!');l=num(l)/d2}else return l}}
    function pow(){var l=un();while(op('^'))l=Math.pow(num(l),num(un()));return l}
    function un(){if(op('-'))return -num(un());if(op('+'))return num(un());return post()}
    function post(){var v=prim();while(op('%'))v=num(v)/100;return v}
    function args(name){
      var a=[],rf=REFFN[name];
      if(!op(')')){do{var x=t[p],y=t[p+1];
        if(rf&&x&&(x.t==='ref'||x.t==='rng')&&y&&y.t==='o'&&(y.v===','||y.v===')')){p++;a.push({__ref:x})}
        else{try{a.push(cmp())}catch(e){if(/^#/.test(e.message)&&e.message!=='#ERR')a.push({__e:e.message});else throw e}}
      }while(op(','));if(!op(')'))throw new Error('#ERR')}
      return a}
    function prim(){
      var x=t[p++];if(!x)throw new Error('#ERR');
      if(x.t==='n'||x.t==='s'||x.t==='b')return x.v;
      if(x.t==='ref'){if(x.c>=26||x.r>=1000)throw new Error('#REF');return cell(x.c,x.r)}
      if(x.t==='rng'){var o=[],c0=Math.min(x.a[0],x.b[0]),c1=Math.max(x.a[0],x.b[0]),r0=Math.min(x.a[1],x.b[1]),r1=Math.max(x.a[1],x.b[1]);
        if(c1>=26||r1>=1000||(c1-c0+1)*(r1-r0+1)>30000)throw new Error('#REF');
        for(var r=r0;r<=r1;r++)for(var c=c0;c<=c1;c++){try{o.push(cell(c,r))}catch(e){if(/^#/.test(e.message))o.push({__e:e.message});else throw e}}
        o.rows=r1-r0+1;o.cols=c1-c0+1;return o}
      if(x.t==='f'){var f=FN[x.v];if(!f)throw new Error('#NAME');if(!op('('))throw new Error('#ERR');var a=args(x.v);
        if(!TOL[x.v]){var fl=flat(a);for(var i=0;i<fl.length;i++)if(fl[i]&&fl[i].__e)throw new Error(fl[i].__e)}
        var res=f(a);if(res&&res.__e)throw new Error(res.__e);return res}
      if(x.t==='o'&&x.v==='('){var v=cmp();if(!op(')'))throw new Error('#ERR');return v}
      throw new Error('#ERR')}
    var v=cmp();if(p<t.length)throw new Error('#ERR');
    if(Array.isArray(v)&&!keep)v=v[0];
    if(v&&v.__e)throw new Error(v.__e);
    if(typeof v==='number'&&!isFinite(v))throw new Error('#NUM');
    return v}
  return{
    value:function(c,r){try{return cell(c,r)}catch(e){return /^#/.test(e.message)?{err:e.message}:{err:'#ERR'}}},
    array:function(c,r){try{return run(String(raw(c,r)).slice(1),true)}catch(e){return null}},
    spills:function(){return spillMap()}}
}
function fmtVal(v){
  if(v&&v.err)return v.err;
  if(v&&v.__d)return v.p?String(v.s):fmtDate(v.s);
  if(typeof v==='boolean')return v?'TRUE':'FALSE';
  if(typeof v==='number'){var r=Math.round(v*1e6)/1e6;return r.toLocaleString('en-US',{maximumFractionDigits:6})}
  return v==null?'':String(v)}
function calc(d){d=norm(d);var e=Engine(d);return function(c,r){return fmtVal(e.value(c,r))}}

function toText(d){
  d=norm(d);var e=Engine(d),get=function(c,r){return fmtVal(e.value(c,r))},maxR=-1,maxC=-1,k,m,sp=e.spills();
  for(k in d.cells){if(String(d.cells[k]).trim()==='')continue;m=/^([A-Z]+)(\d+)$/.exec(k);if(!m)continue;maxC=Math.max(maxC,colIdx(m[1]));maxR=Math.max(maxR,+m[2]-1)}
  for(k in sp){var q=k.split(',');maxC=Math.max(maxC,+q[0]);maxR=Math.max(maxR,+q[1])}
  if(maxR<0)return '';
  var lines=['    | '+Array.from({length:maxC+1},function(_,i){return colName(i)}).join(' | ')];
  for(var r=0;r<=maxR;r++){
    var cells=[],any=false;
    for(var c=0;c<=maxC;c++){var rawv=d.cells[colName(c)+(r+1)];rawv=rawv==null?'':String(rawv).trim();
      if(rawv)any=true;else if(sp[c+','+r]!==undefined){any=true;rawv=get(c,r);cells.push(rawv);continue}
      cells.push(rawv[0]==='='?get(c,r)+' ['+rawv+']':rawv)}
    if(any)lines.push(String(r+1).padStart(3,' ')+' | '+cells.join(' | '))}
  return lines.join('\n')}
function isEmpty(d){d=norm(d);for(var k in d.cells)if(String(d.cells[k]).trim()!=='')return false;return true}

/* ---------- widget ---------- */
var css='.sheetmount{min-width:0;max-width:100%}.bwork,.rcard{min-width:0;max-width:100%}.ash-sh{max-width:100%;border:1.5px solid var(--line,#d9e2e5);border-radius:10px;background:var(--surface,#fff);overflow:hidden}'+
'.ash-sh .shbar{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid var(--line,#d9e2e5);background:#f4f8f8}'+
'.ash-sh .shname{min-width:42px;text-align:center;font:700 12px/1 system-ui,sans-serif;color:#0a7f86;background:#fff;border:1px solid var(--line,#d9e2e5);border-radius:6px;padding:6px 4px}'+
'.ash-sh .shfx{flex:1;min-width:0;border:1px solid var(--line,#d9e2e5);border-radius:6px;padding:6px 8px;font:13px ui-monospace,Consolas,monospace;background:#fff}'+
'.ash-sh .shscroll{overflow:auto;max-height:430px}'+
'.ash-sh table{border-collapse:separate;border-spacing:0;font:13.5px system-ui,sans-serif;width:max-content;min-width:100%}'+
'.ash-sh th{position:sticky;top:0;z-index:2;background:#eef3f4;color:#5b6b70;font-weight:600;font-size:12px;padding:4px 6px;border-right:1px solid #dfe7e9;border-bottom:1px solid #dfe7e9;text-align:center}'+
'.ash-sh th.rn,.ash-sh td.rn{position:sticky;left:0;z-index:1;background:#eef3f4;color:#5b6b70;width:34px;min-width:34px;text-align:center;font-size:12px;border-right:1px solid #dfe7e9;border-bottom:1px solid #dfe7e9}'+
'.ash-sh th.rn{z-index:3}'+
'.ash-sh td{padding:0;border-right:1px solid #e6eced;border-bottom:1px solid #e6eced}'+
'.ash-sh td input{display:block;width:100%;min-width:0;box-sizing:border-box;border:0;border-radius:0;padding:7px 8px;font:inherit!important;font-size:14px!important;background:transparent;color:inherit;outline:0}'+
''+
'.ash-sh td input.num{text-align:right;font-variant-numeric:tabular-nums}'+
'.ash-sh td input:focus{box-shadow:inset 0 0 0 2px #0a9aa2;background:#f0fbfb}'+
'.ash-sh td input.err{color:#c0392b}'+
'.ash-sh .shfoot{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:6px 8px;border-top:1px solid var(--line,#d9e2e5);background:#f4f8f8;font-size:12.5px;color:#5b6b70}'+
'.ash-sh .shfoot button{border:1px solid var(--line,#d9e2e5);background:#fff;border-radius:6px;padding:4px 10px;font:inherit;cursor:pointer;color:#0a7f86}'+
'.ash-sh .shfoot .sp{flex:1}'+
'.ash-sh td.sel input{background:#dff3f4}.ash-sh td.pt input{background:#fff6e0;box-shadow:inset 0 0 0 2px #e08a00}.ash-sh .shs{color:#0a7f86;font-weight:600}'+
'.amode{display:inline-flex;margin:2px 0 8px;border:1.5px solid var(--line,#d9e2e5);border-radius:10px;overflow:hidden}'+
'.amode button{border:0;background:#fff;padding:7px 14px;font:inherit;font-size:13.5px;font-weight:600;color:#5b6b70;cursor:pointer}'+
'.amode button+button{border-left:1.5px solid var(--line,#d9e2e5)}'+
'.amode button.on{background:#0a9aa2;color:#fff}';
function injectCss(){if(document.getElementById('ash-sheet-css'))return;var s=document.createElement('style');s.id='ash-sheet-css';s.textContent=css;document.head.appendChild(s)}

function mount(el,data,opts){
  opts=opts||{};injectCss();var d=norm(data),ro=!!opts.readonly,act=null,rows;
  if(ro){var used=0,k0,m0;for(k0 in d.cells){if(String(d.cells[k0]).trim()==='')continue;m0=/^([A-Z]+)(\d+)$/.exec(k0);if(m0)used=Math.max(used,+m0[2])}rows=Math.min(d.r,Math.max(10,used+2))}
  else{if(d.r<500)d.r=500;if(d.c<10)d.c=10;rows=d.r}
  var sel=null,ptOn=false,lastPt=null,ptAnchor=null,ptEd=null,ptDrag=false,dragging=false;
  function rowHtml(r){var h='<tr><td class="rn">'+(r+1)+'</td>';for(var c=0;c<d.c;c++)h+='<td><input data-c="'+c+'" data-r="'+r+'" '+(ro?'readonly tabindex="-1" ':'')+'autocomplete="off" spellcheck="false"></td>';return h+'</tr>'}
  function build(){
    var h='<div class="ash-sh">'+(ro?'':'<div class="shbar"><span class="shname" id="shn">A1</span><input class="shfx" id="shf" placeholder="Type a number, text or a formula such as =B2*C2 or =SUM(B2:B6). While typing a formula, click or drag cells to insert them." autocomplete="off" spellcheck="false"></div>')+
    '<div class="shscroll"><table style="table-layout:fixed;width:'+(36+190+(d.c-1)*112)+'px"><colgroup><col style="width:36px"><col style="width:190px">'+new Array(d.c).join('<col style="width:112px">')+'</colgroup><thead><tr><th class="rn"></th>';
    for(var c=0;c<d.c;c++)h+='<th>'+colName(c)+'</th>';
    h+='</tr></thead><tbody>';
    for(var r=0;r<rows;r++)h+=rowHtml(r);
    h+='</tbody></table></div>'+(ro?'':'<div class="shfoot"><button type="button" data-sh="row">+ 50 Rows</button><button type="button" data-sh="col">+ Column</button><span class="shs" id="shs"></span><span class="sp"></span><span>Formulas start with =  ·  click or drag cells to insert references  ·  Enter moves down</span></div>')+'</div>';
    el.innerHTML=h;sel=null;paint()}
  function key(i){return colName(+i.dataset.c)+(+i.dataset.r+1)}
  function paint(){
    var get=calc(d);
    el.querySelectorAll('td input').forEach(function(i){
      if(i===document.activeElement&&!ro)return;
      var k=key(i),rawv=d.cells[k];rawv=rawv==null?'':String(rawv);
      var show=rawv[0]==='='?get(+i.dataset.c,+i.dataset.r):rawv;
      if(rawv===''){show=get(+i.dataset.c,+i.dataset.r)}
      if(rawv!==''&&rawv[0]!=='='){var v=get(+i.dataset.c,+i.dataset.r);show=(typeof v==='string'&&/^[\d,.\-]+$/.test(rawv.trim()))?v:rawv}
      i.value=show;i.classList.toggle('err',/^#/.test(show));
      i.classList.toggle('num',/^[\(\-+]?[\d,]+\.?\d*\)?%?$/.test(show))})}
  function setRaw(k,v){if(v==='')delete d.cells[k];else d.cells[k]=v;if(opts.onChange)opts.onChange(d)}
  build();
  if(ro)return;
  var fx=el.querySelector('#shf'),nm=el.querySelector('#shn'),shs=el.querySelector('#shs');
  function cellEl(c,r){return el.querySelector('td input[data-c="'+c+'"][data-r="'+r+'"]')}
  function rangeOf(a,b){return{c0:Math.min(a[0],b[0]),c1:Math.max(a[0],b[0]),r0:Math.min(a[1],b[1]),r1:Math.max(a[1],b[1])}}
  function refText(a,b){var g=rangeOf(a,b);var t=colName(g.c0)+(g.r0+1);return (g.c0===g.c1&&g.r0===g.r1)?t:t+':'+colName(g.c1)+(g.r1+1)}
  function clearMarks(){el.querySelectorAll('td.sel,td.pt').forEach(function(t){t.classList.remove('sel','pt')});ptOn=false}
  function mark(a,b,cls){clearMarks();var g=rangeOf(a,b);if((g.c1-g.c0+1)*(g.r1-g.r0+1)>3000)return;
    for(var r=g.r0;r<=g.r1;r++)for(var c=g.c0;c<=g.c1;c++){var x=cellEl(c,r);if(x)x.parentNode.classList.add(cls)}
    ptOn=cls==='pt'}
  function multi(){return sel&&(sel.a[0]!==sel.b[0]||sel.a[1]!==sel.b[1])}
  function drawSel(){
    if(!multi()){clearMarks();if(shs)shs.textContent='';if(act&&nm)nm.textContent=key(act);return}
    mark(sel.a,sel.b,'sel');nm.textContent=refText(sel.a,sel.b);
    var g=rangeOf(sel.a,sel.b),e=Engine(d),n=0,sum=0,cnt=0;
    for(var r=g.r0;r<=g.r1;r++)for(var c=g.c0;c<=g.c1;c++){cnt++;var v=e.value(c,r);if(typeof v==='number'){n++;sum+=v}}
    shs.textContent=n?('Sum '+fmtVal(sum)+'  ·  Average '+fmtVal(sum/n)+'  ·  Count '+n):('Count '+cnt)}
  function editor(){var a=document.activeElement;return(a===fx||(act&&a===act))?a:null}
  function pointable(ed){
    if(!ed||ed.value.charAt(0)!=='=')return false;
    var p=ed.selectionStart;if(lastPt&&p===lastPt.end&&ed.selectionEnd===p)return true;
    var before=ed.value.slice(0,p).replace(/\s+$/,'');
    return before.length>0&&/[=+\-*\/^&(,<>]$/.test(before)}
  function insertRef(ed,txt){
    var st=ed.selectionStart,en=ed.selectionEnd;
    if(lastPt&&st===lastPt.end&&en===st){st=lastPt.start}
    var v=ed.value;ed.value=v.slice(0,st)+txt+v.slice(en);var pos=st+txt.length;ed.setSelectionRange(pos,pos);lastPt={start:st,end:pos};
    if(ed===fx){act.value=fx.value}else{fx.value=act.value}
    setRaw(key(act),ed.value);paint()}
  function addRows(n){var from=d.r;n=Math.min(n,MAXR-d.r);if(n<=0)return 0;var h='';d.r+=n;rows=d.r;for(var r=from;r<d.r;r++)h+=rowHtml(r);
    el.querySelector('tbody').insertAdjacentHTML('beforeend',h);paint();if(opts.onChange)opts.onChange(d);return n}
  function goTo(t){if(t[0]<0||t[0]>=d.c||t[1]<0)return;var n=cellEl(t[0],t[1]);
    if(!n&&t[1]>=d.r){addRows(50);n=cellEl(t[0],t[1])}
    if(n){n.focus();n.select()}}
  function cellOf(i){return[+i.dataset.c,+i.dataset.r]}

  el.addEventListener('focusin',function(e){var i=e.target;if(!i.matches||!i.matches('td input'))return;act=i;var k=key(i);i.value=d.cells[k]==null?'':d.cells[k];nm.textContent=k;fx.value=i.value;lastPt=null;
    if(!dragging||!sel){sel={a:cellOf(i),b:cellOf(i)}}drawSel();paint()});
  el.addEventListener('focusout',function(e){var i=e.target;if(i.matches&&i.matches('td input')){setTimeout(function(){if(!el.contains(document.activeElement)||document.activeElement.matches('td input')===false)paint()},0)}});
  el.addEventListener('input',function(e){var i=e.target;lastPt=null;
    if(i===fx){if(act){act.value=fx.value;setRaw(key(act),fx.value);paint()}return}
    if(i.matches('td input')){setRaw(key(i),i.value);fx.value=i.value;paint()}});
  fx.addEventListener('keydown',function(e){lastPt=null;if(ptOn)clearMarks();
    if(e.key==='Enter'&&act){e.preventDefault();goTo([+act.dataset.c,+act.dataset.r+1])}});
  el.addEventListener('keydown',function(e){var i=e.target;if(!i.matches||!i.matches('td input'))return;
    var r=+i.dataset.r,c=+i.dataset.c,t=null;
    lastPt=null;if(ptOn)clearMarks();
    if(e.key==='Delete'&&multi()){e.preventDefault();var g=rangeOf(sel.a,sel.b);for(var rr=g.r0;rr<=g.r1;rr++)for(var cc=g.c0;cc<=g.c1;cc++)delete d.cells[colName(cc)+(rr+1)];
      i.value='';fx.value='';if(opts.onChange)opts.onChange(d);paint();return}
    if(e.key==='Enter'||e.key==='ArrowDown'){t=[c,r+1]}else if(e.key==='ArrowUp'){t=[c,r-1]}
    else if(e.key==='ArrowRight'&&i.selectionStart===i.value.length){t=[c+1,r]}else if(e.key==='ArrowLeft'&&i.selectionStart===0){t=[c-1,r]}
    if(t){e.preventDefault();goTo(t)}});
  el.addEventListener('mousedown',function(e){var i=e.target;if(e.button)return;if(!i.matches||!i.matches('td input'))return;
    var ed=editor(),cell=cellOf(i);
    if(ed&&i!==act&&pointable(ed)){e.preventDefault();ptEd=ed;ptAnchor=cell;ptDrag=true;mark(cell,cell,'pt');insertRef(ed,refText(cell,cell));return}
    if(e.shiftKey&&act){e.preventDefault();sel={a:cellOf(act),b:cell};drawSel();return}
    dragging=true;sel={a:cell,b:cell}});
  el.addEventListener('mouseover',function(e){if(!(e.buttons&1)){ptDrag=false;dragging=false;return}
    var i=e.target;if(!i.matches||!i.matches('td input'))return;var cell=cellOf(i);
    if(ptDrag&&ptEd){mark(ptAnchor,cell,'pt');insertRef(ptEd,refText(ptAnchor,cell))}
    else if(dragging&&sel){if(sel.b[0]!==cell[0]||sel.b[1]!==cell[1]){sel.b=cell;drawSel()}}});
  el.addEventListener('mouseup',function(){ptDrag=false;dragging=false});
  el.addEventListener('copy',function(e){if(!multi()||!e.clipboardData)return;var g=rangeOf(sel.a,sel.b),out=[];
    for(var r=g.r0;r<=g.r1;r++){var row=[];for(var c=g.c0;c<=g.c1;c++){var v=d.cells[colName(c)+(r+1)];row.push(v==null?'':v)}out.push(row.join('\t'))}
    e.clipboardData.setData('text/plain',out.join('\n'));e.preventDefault()});
  el.addEventListener('paste',function(e){var i=e.target;if(!i.matches||!i.matches('td input')||!e.clipboardData)return;
    var t=e.clipboardData.getData('text');if(!/[\t\n]/.test(t.replace(/\r?\n$/,'')))return;
    e.preventDefault();var lines=t.replace(/\r/g,'').replace(/\n$/,'').split('\n'),c0=+i.dataset.c,r0=+i.dataset.r;
    var need=r0+lines.length-d.r;if(need>0)addRows(need);
    lines.forEach(function(ln,a){ln.split('\t').forEach(function(v,b){var c=c0+b,r=r0+a;if(c>=d.c||r>=d.r)return;var k=colName(c)+(r+1);if(v==='')delete d.cells[k];else d.cells[k]=v})});
    i.value=d.cells[key(i)]||'';fx.value=i.value;if(opts.onChange)opts.onChange(d);paint()});
  el.addEventListener('click',function(e){var b=e.target.closest('[data-sh]');if(!b)return;
    if(b.dataset.sh==='row'){addRows(50);return}
    if(b.dataset.sh==='col'&&d.c<MAXC)d.c+=1;else return;
    var sc=el.querySelector('.shscroll'),st=sc.scrollTop,sl=sc.scrollLeft;build();var s2=el.querySelector('.shscroll');s2.scrollTop=st;s2.scrollLeft=sl;
    if(opts.onChange)opts.onChange(d);
    fx=el.querySelector('#shf');nm=el.querySelector('#shn');shs=el.querySelector('#shs');bindFx()});
  function bindFx(){fx.addEventListener('keydown',function(e){lastPt=null;if(ptOn)clearMarks();if(e.key==='Enter'&&act){e.preventDefault();goTo([+act.dataset.c,+act.dataset.r+1])}})}
}
root.ASheet={blank:blank,mount:mount,toText:toText,isEmpty:isEmpty,calc:calc,_norm:norm};
if(typeof module!=='undefined')module.exports=root.ASheet;
})(typeof window!=='undefined'?window:globalThis);
