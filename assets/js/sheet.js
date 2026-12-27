/* ACCA Study Hub - small spreadsheet answer grid (no external libraries).
   window.ASheet = { blank(), mount(el,data,opts), toText(data), isEmpty(data), calc(data) }
   data = { r:rows, c:columns, cells:{ "A1":"raw text or =formula" } }          */
(function(root){
'use strict';
var COLS='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function colName(i){var s='';i++;while(i>0){var m=(i-1)%26;s=COLS[m]+s;i=Math.floor((i-1)/26)}return s}
function colIdx(s){var n=0;for(var i=0;i<s.length;i++)n=n*26+(s.charCodeAt(i)-64);return n-1}
function blank(){return{r:20,c:8,cells:{}}}
function norm(d){d=d||blank();d.r=Math.max(5,Math.min(200,d.r|0||20));d.c=Math.max(2,Math.min(26,d.c|0||8));d.cells=d.cells||{};return d}

/* ---------- formula engine ---------- */
function tokenize(s){
  var t=[],i=0,m;
  while(i<s.length){
    var ch=s[i];
    if(/\s/.test(ch)){i++;continue}
    if(ch==='"'){var j=s.indexOf('"',i+1);if(j<0)throw new Error('#ERR');t.push({t:'s',v:s.slice(i+1,j)});i=j+1;continue}
    if((m=/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)))){t.push({t:'n',v:parseFloat(m[0])});i+=m[0].length;continue}
    if((m=/^\$?([A-Za-z]{1,2})\$?(\d+)(?::\$?([A-Za-z]{1,2})\$?(\d+))?/.exec(s.slice(i)))&&!/^[A-Za-z]/.test(s.slice(i+m[0].length))){
      if(m[3]){t.push({t:'rng',a:[colIdx(m[1].toUpperCase()),+m[2]-1],b:[colIdx(m[3].toUpperCase()),+m[4]-1]})}
      else t.push({t:'ref',c:colIdx(m[1].toUpperCase()),r:+m[2]-1});
      i+=m[0].length;continue}
    if((m=/^[A-Za-z_][A-Za-z0-9_.]*/.exec(s.slice(i)))){var u=m[0].toUpperCase();if(u==='TRUE'||u==='FALSE')t.push({t:'n',v:u==='TRUE'?1:0});else t.push({t:'f',v:u});i+=m[0].length;continue}
    var two=s.substr(i,2);
    if(two==='<>'||two==='<='||two==='>='){t.push({t:'o',v:two});i+=2;continue}
    if('+-*/^&=<>%(),'.indexOf(ch)>=0){t.push({t:'o',v:ch});i++;continue}
    throw new Error('#ERR');
  }
  return t;
}
function Engine(d){
  var memo={},busy={};
  function raw(c,r){return d.cells[colName(c)+(r+1)]}
  function cell(c,r){
    var k=c+','+r;if(k in memo)return memo[k];
    if(busy[k])throw new Error('#CIRC');
    busy[k]=1;var v;
    try{v=evalRaw(raw(c,r))}finally{delete busy[k]}
    memo[k]=v;return v}
  function evalRaw(x){
    if(x==null||x==='')return '';
    x=String(x);
    if(x[0]==='='){return run(x.slice(1))}
    var n=x.replace(/,/g,'').trim();
    if(/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(n))return parseFloat(n);
    if(/^\(\s*[\d,]+\.?\d*\s*\)$/.test(x.trim()))return -parseFloat(x.replace(/[(),\s]/g,''));
    if(/^[+-]?(\d+\.?\d*|\.\d+)%$/.test(n))return parseFloat(n)/100;
    return x}
  function num(v){if(v===''||v==null)return 0;if(typeof v==='number')return v;var f=parseFloat(String(v).replace(/,/g,''));if(isNaN(f))throw new Error('#VALUE');return f}
  function flat(args){var o=[];args.forEach(function(a){if(Array.isArray(a))a.forEach(function(x){o.push(x)});else o.push(a)});return o}
  function nums(args){return flat(args).filter(function(v){return typeof v==='number'})}
  var FN={
    SUM:function(a){return nums(a).reduce(function(s,x){return s+x},0)},
    AVERAGE:function(a){var n=nums(a);if(!n.length)throw new Error('#DIV/0!');return n.reduce(function(s,x){return s+x},0)/n.length},
    MIN:function(a){var n=nums(a);return n.length?Math.min.apply(null,n):0},
    MAX:function(a){var n=nums(a);return n.length?Math.max.apply(null,n):0},
    COUNT:function(a){return nums(a).length},
    PRODUCT:function(a){return nums(a).reduce(function(s,x){return s*x},1)},
    ABS:function(a){return Math.abs(num(a[0]))},
    SQRT:function(a){var x=num(a[0]);if(x<0)throw new Error('#NUM');return Math.sqrt(x)},
    POWER:function(a){return Math.pow(num(a[0]),num(a[1]))},
    ROUND:function(a){var p=Math.pow(10,a[1]==null?0:num(a[1])),x=num(a[0]);return Math.sign(x)*Math.round(Math.abs(x)*p+1e-9)/p},
    ROUNDUP:function(a){var p=Math.pow(10,a[1]==null?0:num(a[1])),x=num(a[0]);return Math.sign(x)*Math.ceil(Math.abs(x)*p-1e-9)/p},
    ROUNDDOWN:function(a){var p=Math.pow(10,a[1]==null?0:num(a[1])),x=num(a[0]);return Math.sign(x)*Math.floor(Math.abs(x)*p+1e-9)/p},
    IF:function(a){return num(a[0])?a[1]:(a.length>2?a[2]:0)},
    AND:function(a){return flat(a).every(function(x){return num(x)})?1:0},
    OR:function(a){return flat(a).some(function(x){return num(x)})?1:0},
    NPV:function(a){var r=num(a[0]),cf=nums(a.slice(1)),s=0;cf.forEach(function(x,i){s+=x/Math.pow(1+r,i+1)});return s}
  };
  function run(src){
    var t=tokenize(src),p=0;
    function pk(){return t[p]}
    function op(v){var x=t[p];if(x&&x.t==='o'&&x.v===v){p++;return true}return false}
    function cmp(){
      var l=cat();
      for(;;){var x=pk();
        if(x&&x.t==='o'&&['=','<>','<','>','<=','>='].indexOf(x.v)>=0){p++;var r=cat(),a=l,b=r;
          if(typeof a!=='number'||typeof b!=='number'){a=String(a).toLowerCase();b=String(b).toLowerCase()}
          l=({'=':a===b,'<>':a!==b,'<':a<b,'>':a>b,'<=':a<=b,'>=':a>=b})[x.v]?1:0}
        else return l}}
    function cat(){var l=add();while(op('&')){l=String(l)+String(add())}return l}
    function add(){var l=mul();for(;;){if(op('+'))l=num(l)+num(mul());else if(op('-'))l=num(l)-num(mul());else return l}}
    function mul(){var l=pow();for(;;){if(op('*'))l=num(l)*num(pow());else if(op('/')){var d2=num(pow());if(d2===0)throw new Error('#DIV/0!');l=num(l)/d2}else return l}}
    function pow(){var l=un();while(op('^'))l=Math.pow(num(l),num(un()));return l}
    function un(){if(op('-'))return -num(un());if(op('+'))return num(un());return post()}
    function post(){var v=prim();while(op('%'))v=num(v)/100;return v}
    function prim(){
      var x=t[p++];if(!x)throw new Error('#ERR');
      if(x.t==='n'||x.t==='s')return x.v;
      if(x.t==='ref'){if(x.c>=26||x.r>=500)throw new Error('#REF');return cell(x.c,x.r)}
      if(x.t==='rng'){var o=[],c0=Math.min(x.a[0],x.b[0]),c1=Math.max(x.a[0],x.b[0]),r0=Math.min(x.a[1],x.b[1]),r1=Math.max(x.a[1],x.b[1]);
        if((c1-c0+1)*(r1-r0+1)>5000)throw new Error('#REF');
        for(var r=r0;r<=r1;r++)for(var c=c0;c<=c1;c++)o.push(cell(c,r));return o}
      if(x.t==='f'){var f=FN[x.v];if(!f)throw new Error('#NAME');if(!op('('))throw new Error('#ERR');var args=[];
        if(!op(')')){do{args.push(cmp())}while(op(','));if(!op(')'))throw new Error('#ERR')}
        return f(args)}
      if(x.t==='o'&&x.v==='('){var v=cmp();if(!op(')'))throw new Error('#ERR');return v}
      throw new Error('#ERR')}
    var v=cmp();if(p<t.length)throw new Error('#ERR');
    if(Array.isArray(v))v=v[0];
    if(typeof v==='number'&&!isFinite(v))throw new Error('#NUM');
    return v}
  return{value:function(c,r){try{return cell(c,r)}catch(e){return /^#/.test(e.message)?{err:e.message}:{err:'#ERR'}}}}
}
function fmtVal(v){
  if(v&&v.err)return v.err;
  if(typeof v==='number'){var r=Math.round(v*1e6)/1e6;return r.toLocaleString('en-US',{maximumFractionDigits:6})}
  return v==null?'':String(v)}
function calc(d){d=norm(d);var e=Engine(d);return function(c,r){return fmtVal(e.value(c,r))}}

function toText(d){
  d=norm(d);var get=calc(d),maxR=-1,maxC=-1,k,m;
  for(k in d.cells){if(String(d.cells[k]).trim()==='')continue;m=/^([A-Z]+)(\d+)$/.exec(k);if(!m)continue;maxC=Math.max(maxC,colIdx(m[1]));maxR=Math.max(maxR,+m[2]-1)}
  if(maxR<0)return '';
  var lines=['    | '+Array.from({length:maxC+1},function(_,i){return colName(i)}).join(' | ')];
  for(var r=0;r<=maxR;r++){
    var cells=[],any=false;
    for(var c=0;c<=maxC;c++){var rawv=d.cells[colName(c)+(r+1)];rawv=rawv==null?'':String(rawv).trim();
      if(rawv)any=true;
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
'.amode{display:inline-flex;margin:2px 0 8px;border:1.5px solid var(--line,#d9e2e5);border-radius:10px;overflow:hidden}'+
'.amode button{border:0;background:#fff;padding:7px 14px;font:inherit;font-size:13.5px;font-weight:600;color:#5b6b70;cursor:pointer}'+
'.amode button+button{border-left:1.5px solid var(--line,#d9e2e5)}'+
'.amode button.on{background:#0a9aa2;color:#fff}';
function injectCss(){if(document.getElementById('ash-sheet-css'))return;var s=document.createElement('style');s.id='ash-sheet-css';s.textContent=css;document.head.appendChild(s)}

function mount(el,data,opts){
  opts=opts||{};injectCss();var d=norm(data),ro=!!opts.readonly,act=null;
  function build(){
    var h='<div class="ash-sh">'+(ro?'':'<div class="shbar"><span class="shname" id="shn">A1</span><input class="shfx" id="shf" placeholder="Type a number, text or a formula such as =B2*C2 or =SUM(B2:B6)" autocomplete="off" spellcheck="false"></div>')+
    '<div class="shscroll"><table style="table-layout:fixed;width:'+(36+190+(d.c-1)*112)+'px"><colgroup><col style="width:36px"><col style="width:190px">'+new Array(d.c).join('<col style="width:112px">')+'</colgroup><thead><tr><th class="rn"></th>';
    for(var c=0;c<d.c;c++)h+='<th>'+colName(c)+'</th>';
    h+='</tr></thead><tbody>';
    for(var r=0;r<d.r;r++){h+='<tr><td class="rn">'+(r+1)+'</td>';for(c=0;c<d.c;c++)h+='<td><input data-c="'+c+'" data-r="'+r+'" '+(ro?'readonly tabindex="-1" ':'')+'autocomplete="off" spellcheck="false"></td>';h+='</tr>'}
    h+='</tbody></table></div>'+(ro?'':'<div class="shfoot"><button type="button" data-sh="row">+ Row</button><button type="button" data-sh="col">+ Column</button><span class="sp"></span><span>Formulas start with =  ·  Enter moves down  ·  Tab moves right</span></div>')+'</div>';
    el.innerHTML=h;paint()}
  function key(i){return colName(+i.dataset.c)+(+i.dataset.r+1)}
  function paint(){
    var get=calc(d);
    el.querySelectorAll('td input').forEach(function(i){
      if(i===document.activeElement&&!ro)return;
      var k=key(i),rawv=d.cells[k];rawv=rawv==null?'':String(rawv);
      var show=rawv[0]==='='?get(+i.dataset.c,+i.dataset.r):rawv;
      if(rawv[0]!=='='){var v=get(+i.dataset.c,+i.dataset.r);show=(typeof v==='string'&&/^[\d,.\-]+$/.test(rawv.trim()))?v:rawv}
      i.value=show;i.classList.toggle('err',/^#/.test(show));
      i.classList.toggle('num',/^[\(\-+]?[\d,]+\.?\d*\)?%?$/.test(show))})}
  function setRaw(k,v){if(v==='')delete d.cells[k];else d.cells[k]=v;if(opts.onChange)opts.onChange(d)}
  build();
  if(ro)return;
  var fx=el.querySelector('#shf'),nm=el.querySelector('#shn');
  el.addEventListener('focusin',function(e){var i=e.target;if(!i.matches||!i.matches('td input'))return;act=i;var k=key(i);i.value=d.cells[k]==null?'':d.cells[k];nm.textContent=k;fx.value=i.value;paint()});
  el.addEventListener('focusout',function(e){var i=e.target;if(i.matches&&i.matches('td input')){setTimeout(function(){if(!el.contains(document.activeElement)||document.activeElement.matches('td input')===false)paint()},0)}});
  el.addEventListener('input',function(e){var i=e.target;
    if(i===fx){if(act){act.value=fx.value;setRaw(key(act),fx.value);paintOthers()}return}
    if(i.matches('td input')){setRaw(key(i),i.value);fx.value=i.value;paintOthers()}});
  function paintOthers(){paint()}
  el.addEventListener('keydown',function(e){var i=e.target;if(!i.matches||!i.matches('td input'))return;
    var r=+i.dataset.r,c=+i.dataset.c,t=null;
    if(e.key==='Enter'||e.key==='ArrowDown'){t=[c,r+1]}else if(e.key==='ArrowUp'){t=[c,r-1]}
    else if(e.key==='ArrowRight'&&i.selectionStart===i.value.length){t=[c+1,r]}else if(e.key==='ArrowLeft'&&i.selectionStart===0){t=[c-1,r]}
    if(t){var n=el.querySelector('td input[data-c="'+t[0]+'"][data-r="'+t[1]+'"]');if(n){e.preventDefault();n.focus();n.select()}}});
  el.addEventListener('click',function(e){var b=e.target.closest('[data-sh]');if(!b)return;
    if(b.dataset.sh==='row'&&d.r<200)d.r+=5;else if(b.dataset.sh==='col'&&d.c<26)d.c+=1;else return;
    var sc=el.querySelector('.shscroll'),st=sc.scrollTop,sl=sc.scrollLeft;build();var s2=el.querySelector('.shscroll');s2.scrollTop=st;s2.scrollLeft=sl;
    if(opts.onChange)opts.onChange(d);
    var o=el.querySelector('#shf');fx=o;nm=el.querySelector('#shn')});
}
root.ASheet={blank:blank,mount:mount,toText:toText,isEmpty:isEmpty,calc:calc,_norm:norm};
if(typeof module!=='undefined')module.exports=root.ASheet;
})(typeof window!=='undefined'?window:globalThis);
