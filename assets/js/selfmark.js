/* "Answer it yourself" questions: type an answer, submit, then the model answer and the two self-mark options unlock. */
(function(){
  var page=location.pathname.split('/').pop().replace('.html','');
  var PRE='ash-typed-'+page+'-'+(new URLSearchParams(location.search).get('uid')||window.__ASH_UID||'guest')+'-';
  var mem={};
  function get(n){try{var v=localStorage.getItem(PRE+n);if(v!==null)return v}catch(e){}return n in mem?mem[n]:null}
  function put(n,v){mem[n]=v;try{localStorage.setItem(PRE+n,v)}catch(e){}}
  function del(n){delete mem[n];try{localStorage.removeItem(PRE+n)}catch(e){}}
  var pending=false, drafts={};
  function models(root){return [].filter.call(root.querySelectorAll('details:not(.mobile-scen)'),function(d){var s=d.querySelector('summary');return s&&/model answer/i.test(s.textContent)})}
  function run(){
    var first=[].find.call(document.querySelectorAll('button[data-act="pick"]'),function(b){return /My answer matched the model answer/.test(b.textContent)});
    if(!first){pending=false;return}
    var n=first.dataset.n, opts=first.parentNode, grid=first.closest('.grid')||document, saved=get(n);
    var marked=!!opts.querySelector('.right,.wrong,.missed');
    var done=saved!==null||marked;
    pending=!done;
    models(grid).forEach(function(d){d.style.display=done?'':'none';if(done&&!d.dataset.sm){d.open=true;d.dataset.sm=1}});
    if(!done)[].forEach.call(opts.querySelectorAll('button'),function(b){if(!b.disabled){b.disabled=true;b.dataset.smOff=1}});
    else{
      [].forEach.call(opts.querySelectorAll('button[data-sm-off]'),function(b){b.disabled=false;b.removeAttribute('data-sm-off')});
      var g=grid.querySelector('.gatebox [data-act="reveal"]');if(g){g.click();return}
    }
    var old=opts.parentNode.querySelector('.smbox');
    if(old&&old.dataset.n===n&&old.dataset.done===String(done))return;
    if(old)old.remove();
    var box=document.createElement('div');box.className='smbox';box.dataset.n=n;box.dataset.done=String(done);
    if(done){
      box.innerHTML='<b>Your answer</b><div class="smyour"></div><p>Compare it with the model answer, then choose below.</p>';
      box.querySelector('.smyour').textContent=saved||'(not typed)';
    }else{
      box.innerHTML='<b>Your answer</b><textarea rows="4" placeholder="Type your answer here"></textarea><button type="button" class="btn">Submit answer</button><span role="alert"></span>';
      var t=box.querySelector('textarea');t.value=drafts[n]||'';t.oninput=function(){drafts[n]=t.value};
      box.querySelector('button').onclick=function(){if(!t.value.trim()){box.querySelector('span').textContent='Type your answer first.';t.focus();return}put(n,t.value.trim());run()};
    }
    opts.parentNode.insertBefore(box,opts);
  }
  /* typing must not trigger the page's keyboard shortcuts, and shortcuts must not pick an option early */
  window.addEventListener('keydown',function(e){
    if(e.target.closest&&e.target.closest('.smbox')){e.stopPropagation();return}
    if(pending&&/^([1-5a-e]|enter)$/i.test(e.key)&&!(e.target.closest&&e.target.closest('button,summary,a,input,textarea,select')))e.stopPropagation();
  },true);
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-act="retry"]');if(b){del(b.dataset.n);delete drafts[b.dataset.n]}
  },true);
  var css=document.createElement('style');
  css.textContent='.gatebox{display:none!important}.smbox{margin:0 0 12px}.smbox b{display:block;margin-bottom:6px}.smbox textarea{display:block;width:100%;box-sizing:border-box;padding:10px;border:1px solid #cfe0ea;border-radius:10px;font:inherit;background:#fff;color:#0f2747;resize:vertical;margin-bottom:8px}.smbox span{margin-left:10px;color:#c2372f}.smbox .smyour{white-space:pre-wrap;background:#f1f6f8;border-radius:10px;padding:10px}.opt:disabled{cursor:not-allowed}';
  document.head.appendChild(css);
  new MutationObserver(run).observe(document.body,{childList:true,subtree:true});
  run();
})();
